<template>
  <div>
    <!-- Step 2: 2FA Verification -->
    <template v-if="mfaStep">
      <div class="login-header">
        <div class="login-title">两步验证</div>
        <t-button theme="default" variant="text" @click="resetMfaStep">
          返回登录
        </t-button>
      </div>
      <p class="mfa-tip">
        请输入验证器 App 的 6 位动态码，或使用一次性恢复码完成登录。
      </p>
      <t-form
        v-if="mfaMethods.includes('totp')"
        :data="mfaForm"
        label-align="top"
        @submit="handleVerifyTotp"
      >
        <t-form-item label="验证码 / 恢复码" name="code">
          <t-input
            v-model="mfaForm.code"
            placeholder="例如 123456 或 XXXX-XXXX"
            autofocus
          />
        </t-form-item>
        <t-button
          theme="primary"
          type="submit"
          style="margin-top: 24px; width: 100%"
          :loading="submitting"
          >验证并登录</t-button
        >
      </t-form>

      <t-button
        v-if="mfaMethods.includes('passkey') && passkeySupported"
        theme="default"
        variant="outline"
        style="margin-top: 12px; width: 100%"
        :loading="passkeyLoading"
        @click="handle2faPasskey"
        >使用 Passkey 验证</t-button
      >
    </template>

    <!-- Step 1: Standard Login + Passwordless Passkey -->
    <template v-else>
      <div class="login-header">
        <div class="login-title">欢迎回来</div>
        <t-button theme="default" variant="text" @click="handleGoBackClick">
          <template #icon>
            <arrow-right-icon />
          </template>
          注册
        </t-button>
      </div>
      <t-form
        ref="form"
        :data="formData"
        :rules="rules"
        :colon="true"
        label-align="top"
        @submit="handleSubmit"
      >
        <t-form-item label="ID" name="username">
          <t-input
            v-model="formData.username"
            placeholder="请输入您的 ID"
          ></t-input>
        </t-form-item>
        <t-form-item label="密码" name="password">
          <t-input
            v-model="formData.password"
            type="password"
            placeholder="请输入您的密码"
          ></t-input>
        </t-form-item>
        <t-button
          :class="{ 'has-error': hasError }"
          theme="primary"
          type="submit"
          style="margin-top: 32px; width: 100%; margin-bottom: 12px"
          :loading="submitting"
          >登录</t-button
        >
      </t-form>

      <template v-if="passkeySupported">
        <t-divider style="margin: 12px 0">或</t-divider>
        <t-button
          theme="default"
          variant="outline"
          style="width: 100%"
          :loading="passkeyLoading"
          @click="handlePasswordlessPasskey"
          >使用 Passkey 一键登录</t-button
        >
      </template>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { MessagePlugin } from 'tdesign-vue-next';
import { ArrowRightIcon } from 'tdesign-icons-vue-next';
import type { SubmitContext, FormRule, Data } from 'tdesign-vue-next';
import JSEncrypt from 'jsencrypt';
import { useStore } from 'vuex';

import {
  submitLogin,
  submitLogin2faTotp,
  beginLogin2faPasskey,
  finishLogin2faPasskey,
  beginPasskeyLogin,
  finishPasskeyLogin,
} from '$api';
import { digestSha256, getRsaFromLocalStorage } from '$utils/crypto';
import { processRedirectQuery } from '$utils/url';
import { safeDeleteStorage, safeGetStorage } from '$utils/local-storage';
import {
  isWebAuthnSupported,
  getPasskeyAssertion,
} from '$utils/webauthn';
import type { LastPath } from '$typings/path';
import { key } from '$store';

const router = useRouter();
const route = useRoute();
const store = useStore(key);

const INITIAL_DATA = {
  username: '',
  password: '',
};

const rules: { [key in keyof typeof INITIAL_DATA]: FormRule[] } = {
  username: [
    {
      required: true,
      message: '必填',
      type: 'error',
    },
    {
      min: 1,
      max: 24,
      message: 'ID 长度在 1 - 24 之间',
      type: 'error',
    },
  ],
  password: [{ required: true, message: '必填', type: 'error' }],
};

const formData = ref({ ...INITIAL_DATA });
const submitting = ref<boolean>(false);
const hasError = ref<boolean>(false);

const mfaStep = ref<boolean>(false);
const mfaToken = ref<string>('');
const mfaMethods = ref<string[]>([]);
const mfaForm = ref({ code: '' });
const passkeyLoading = ref<boolean>(false);
const passkeySupported = isWebAuthnSupported();

const resetMfaStep = () => {
  mfaStep.value = false;
  mfaToken.value = '';
  mfaMethods.value = [];
  mfaForm.value.code = '';
};

const handleRedirect = () => {
  const oidcRequestRaw = sessionStorage.getItem('oidc_request');
  if (oidcRequestRaw) {
    const oidcRequest = JSON.parse(oidcRequestRaw);
    sessionStorage.removeItem('oidc_request');
    router.replace({ path: '/oidc/consent', query: oidcRequest });
    return;
  }

  if (processRedirectQuery(route.query)) {
    return;
  }
  router.replace({
    path: safeGetStorage<LastPath>('last_path')?.path ?? '/',
  });
  safeDeleteStorage('last_path');
};

const handleSubmit = async ({ validateResult }: SubmitContext<Data>) => {
  submitting.value = true;
  hasError.value = false;

  if (validateResult !== true) {
    hasError.value = true;
    submitting.value = false;
    return;
  }

  try {
    const {
      data: { token, public_key },
    } = await getRsaFromLocalStorage();
    const { username, password } = formData.value;

    const hashedPass = await digestSha256(password);

    const encrypt = new JSEncrypt();
    encrypt.setPublicKey(public_key);
    const encryptedPass = encrypt.encrypt(hashedPass);

    const submitFormData = {
      username,
      password: encryptedPass,
      rsa_token: token,
    };

    const res = await submitLogin(submitFormData);
    if (!res.isErr) {
      const data = res.response.data;
      if (data?.requires_2fa && data.mfa_token) {
        mfaStep.value = true;
        mfaToken.value = data.mfa_token;
        mfaMethods.value = data.methods ?? ['totp'];
        mfaForm.value.code = '';
        submitting.value = false;
        return;
      }
      MessagePlugin.success('登录成功');
      handleRedirect();
    } else {
      if (res.response.code === 104) {
        MessagePlugin.error('ID 或密码错误，请检查后重试');
      } else {
        MessagePlugin.error('登录失败：' + res.response.msg);
      }
      hasError.value = true;
    }
  } catch (e) {
    MessagePlugin.error('登录失败，请重试');
    console.error(e);
  }
  submitting.value = false;
};

const handleVerifyTotp = async () => {
  const code = mfaForm.value.code.trim();
  if (!code) {
    MessagePlugin.warning('请输入验证码或恢复码');
    return;
  }
  submitting.value = true;
  try {
    const res = await submitLogin2faTotp(mfaToken.value, code);
    if (!res.isErr) {
      MessagePlugin.success('登录成功');
      handleRedirect();
    } else {
      if (res.response.code === 113) {
        MessagePlugin.error('验证会话已过期，请重新输入账号密码');
        resetMfaStep();
      } else {
        MessagePlugin.error('验证码错误，请重试');
      }
    }
  } catch (e) {
    MessagePlugin.error('验证失败，请重试');
    console.error(e);
  } finally {
    submitting.value = false;
  }
};

const handle2faPasskey = async () => {
  passkeyLoading.value = true;
  try {
    const beginRes = await beginLogin2faPasskey(mfaToken.value);
    if (beginRes.isErr) {
      MessagePlugin.error('发起 Passkey 验证失败：' + beginRes.response.msg);
      return;
    }
    const { challenge_token, options } = beginRes.response.data;
    const credential = await getPasskeyAssertion(options);
    const finishRes = await finishLogin2faPasskey(challenge_token, credential);
    if (!finishRes.isErr) {
      MessagePlugin.success('登录成功');
      handleRedirect();
    } else {
      MessagePlugin.error('Passkey 验证失败：' + finishRes.response.msg);
    }
  } catch (e: any) {
    MessagePlugin.error(e?.message || 'Passkey 验证失败');
  } finally {
    passkeyLoading.value = false;
  }
};

const handlePasswordlessPasskey = async () => {
  passkeyLoading.value = true;
  try {
    const beginRes = await beginPasskeyLogin();
    if (beginRes.isErr) {
      MessagePlugin.error('发起 Passkey 登录失败：' + beginRes.response.msg);
      return;
    }
    const { challenge_token, options } = beginRes.response.data;
    const credential = await getPasskeyAssertion(options);
    const finishRes = await finishPasskeyLogin(challenge_token, credential);
    if (!finishRes.isErr) {
      MessagePlugin.success('登录成功');
      handleRedirect();
    } else {
      MessagePlugin.error('Passkey 登录失败：' + finishRes.response.msg);
    }
  } catch (e: any) {
    MessagePlugin.error(e?.message || 'Passkey 登录失败');
  } finally {
    passkeyLoading.value = false;
  }
};

const handleGoBackClick = () => {
  router.replace({ path: '/auth/register', query: route.query });
};

onMounted(async () => {
  const {
    response_type,
    client_id,
    redirect_uri,
    scope,
    state,
    nonce,
    code_challenge,
    code_challenge_method,
  } = route.query;
  if (response_type && client_id && redirect_uri) {
    const oidcRequest: Record<string, any> = {
      response_type,
      client_id,
      redirect_uri,
    };
    if (scope) oidcRequest.scope = scope;
    if (state) oidcRequest.state = state;
    if (nonce) oidcRequest.nonce = nonce;
    if (code_challenge) oidcRequest.code_challenge = code_challenge;
    if (code_challenge_method)
      oidcRequest.code_challenge_method = code_challenge_method;
    sessionStorage.setItem('oidc_request', JSON.stringify(oidcRequest));
  }

  if (store.getters['user/self']) {
    handleRedirect();
    return;
  }

  try {
    await store.dispatch('user/getSelfInfo');
    if (store.getters['user/self']) {
      handleRedirect();
    }
  } catch (e) {
    // not logged in, do nothing
  }
});
</script>

<style scoped>
.login-title {
  font-size: 22px;
  font-weight: bold;
}

.login-header {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 22px;
}

.mfa-tip {
  font-size: 13px;
  color: #666;
  margin-bottom: 16px;
}

.has-error {
  animation: Spring 0.4s ease-in-out 0s 1;
}

:deep(.t-form__item) {
  margin-bottom: 8px;
}

:deep(.t-input__extra) {
  margin: 4px 0 0 0;
}
</style>
