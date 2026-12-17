<template>
  <t-loading v-if="!selfInfo" />
  <div class="form-wrapper" v-else>
    <div style="width: 600px">
      <div class="title-row">
        <div style="font-weight: bold; font-size: 18px">个人信息</div>
        <div>
          <t-button
            :theme="editing ? 'danger' : 'primary'"
            :disabled="submitting"
            @click="switchEditing"
            >{{ editing ? '取消' : '修改' }}
          </t-button>
          <template v-if="editing">
            <t-button
              style="margin-left: 18px"
              theme="primary"
              @click="handleSubmit"
              :loading="submitting"
              >保存
            </t-button>
          </template>
        </div>
      </div>
      <t-form
        ref="form"
        :disabled="!editing || submitting"
        :data="formData"
        :colon="true"
        label-align="top"
        style="width: 600px"
        @submit="handleSubmit"
      >
        <div class="form-row">
          <FaceUploader
            ref="faceUploader"
            style="margin-right: 16px; flex-shrink: 0"
            size="68px"
            :editing="editing"
            :submitting="submitting"
          />
          <t-form-item style="width: 100%" label="ID" name="username">
            <t-tooltip style="width: 100%" content="ID 注册后无法修改">
              <t-input disabled v-model="formData.username"></t-input>
            </t-tooltip>
          </t-form-item>
        </div>
        <br />
        <t-form-item label="用户名" name="nickname">
          <t-input
            v-model="formData.nickname"
            placeholder="请输入用户名"
          ></t-input>
        </t-form-item>
        <t-form-item label="个人签名" name="self_info">
          <t-textarea
            v-model="formData.self_info"
            placeholder="请输入个人签名"
            :maxcharacter="100"
          ></t-textarea>
        </t-form-item>
      </t-form>

      <t-divider style="margin: 32px 0 24px" />

      <!-- Security / 2FA & Passkey Section -->
      <div class="title-row">
        <div style="font-weight: bold; font-size: 18px">
          安全设置（两步验证 / Passkey）
        </div>
      </div>

      <t-card :loading="mfaLoading" bordered style="margin-bottom: 16px">
        <div class="security-row">
          <div>
            <div class="security-title">
              身份验证器 (TOTP)
              <t-tag
                size="small"
                :theme="mfaStatus?.totp_enabled ? 'success' : 'default'"
                style="margin-left: 8px"
                >{{ mfaStatus?.totp_enabled ? '已开启' : '未开启' }}</t-tag
              >
            </div>
            <div class="security-desc">
              <template v-if="mfaStatus?.totp_enabled">
                使用 1Password / Bitwarden / Google Authenticator 保护登录，剩余
                {{ mfaStatus.recovery_codes_remaining }} 个一次性恢复码。
              </template>
              <template v-else>
                绑定 TOTP 验证器后，密码登录需输入 6 位动态码或一次性恢复码。
              </template>
            </div>
          </div>
          <div class="security-actions">
            <template v-if="mfaStatus?.totp_enabled">
              <t-button
                size="small"
                variant="outline"
                @click="openTotpAction('regen')"
                >重置恢复码</t-button
              >
              <t-button
                size="small"
                theme="danger"
                variant="outline"
                @click="openTotpAction('disable')"
                >关闭</t-button
              >
            </template>
            <t-button
              v-else
              size="small"
              theme="primary"
              :loading="totpWorking"
              @click="handleStartTotpSetup"
              >开启 TOTP</t-button
            >
          </div>
        </div>
      </t-card>

      <t-card :loading="mfaLoading" bordered style="margin-bottom: 40px">
        <div class="security-row" style="margin-bottom: 12px">
          <div>
            <div class="security-title">Passkey（通行密钥）</div>
            <div class="security-desc">
              使用指纹、Face ID 或密码管理器一键无密码登录，或作为 2FA 第二步。
            </div>
          </div>
          <t-button
            v-if="passkeySupported"
            size="small"
            theme="primary"
            @click="passkeyDialogVisible = true"
            >添加 Passkey</t-button
          >
          <t-tag v-else size="small" theme="warning">当前浏览器不支持</t-tag>
        </div>

        <t-list
          v-if="mfaStatus && mfaStatus.passkeys.length > 0"
          :split="true"
          size="small"
        >
          <t-list-item v-for="pk in mfaStatus.passkeys" :key="pk.id">
            <div class="passkey-item">
              <div>
                <div class="passkey-name">{{ pk.name }}</div>
                <div class="passkey-meta">
                  创建于 {{ pk.created_at }}
                  <span v-if="pk.last_used_at">
                    · 最近使用 {{ pk.last_used_at }}</span
                  >
                </div>
              </div>
              <t-popconfirm
                content="确定删除这个 Passkey 吗？"
                @confirm="handleDeletePasskey(pk.id)"
              >
                <t-button size="small" theme="danger" variant="text"
                  >删除</t-button
                >
              </t-popconfirm>
            </div>
          </t-list-item>
        </t-list>
        <div v-else class="security-desc">暂未绑定 Passkey</div>
      </t-card>
    </div>

    <!-- TOTP Setup Dialog -->
    <t-dialog
      v-model:visible="totpSetupVisible"
      header="绑定身份验证器 (TOTP)"
      :footer="false"
      width="440px"
    >
      <div class="dialog-body">
        <p class="dialog-tip">
          1. 使用 1Password / Bitwarden / Google Authenticator 扫描下方二维码：
        </p>
        <div class="qr-box">
          <img v-if="totpQrDataUrl" :src="totpQrDataUrl" alt="TOTP QR Code" />
        </div>
        <p class="dialog-tip">或手动输入密钥：</p>
        <t-input :value="totpSecret" readonly style="margin-bottom: 16px" />
        <p class="dialog-tip">2. 输入验证器显示的 6 位动态码完成绑定：</p>
        <t-input
          v-model="totpConfirmCode"
          placeholder="6 位数字验证码"
          style="margin-bottom: 16px"
        />
        <t-button
          theme="primary"
          block
          :loading="totpWorking"
          @click="handleConfirmTotp"
          >确认开启</t-button
        >
      </div>
    </t-dialog>

    <!-- Recovery Codes Display Dialog -->
    <t-dialog
      v-model:visible="recoveryDialogVisible"
      header="请妥善保存一次性恢复码"
      :footer="false"
      width="440px"
    >
      <div class="dialog-body">
        <p class="dialog-tip">
          以下恢复码仅展示一次。更换或丢失验证器设备时，可用任一恢复码登录（每个仅可用一次）：
        </p>
        <div class="recovery-grid">
          <code v-for="code in recoveryCodes" :key="code" class="recovery-code">{{
            code
          }}</code>
        </div>
        <div style="display: flex; gap: 12px; margin-top: 16px">
          <t-button theme="primary" block @click="copyRecoveryCodes"
            >复制全部</t-button
          >
          <t-button
            theme="default"
            block
            @click="recoveryDialogVisible = false"
            >我已保存</t-button
          >
        </div>
      </div>
    </t-dialog>

    <!-- TOTP Disable / Regenerate Confirm Dialog -->
    <t-dialog
      v-model:visible="totpActionVisible"
      :header="
        totpActionMode === 'disable' ? '关闭身份验证器 (TOTP)' : '重置恢复码'
      "
      :confirm-btn="{
        content: '确认',
        theme: totpActionMode === 'disable' ? 'danger' : 'primary',
        loading: totpWorking,
      }"
      @confirm="handleSubmitTotpAction"
    >
      <p class="dialog-tip">
        {{
          totpActionMode === 'disable'
            ? '请输入当前 6 位动态码（或恢复码）以确认关闭 TOTP：'
            : '请输入当前 6 位动态码，旧恢复码将立即全部失效：'
        }}
      </p>
      <t-input v-model="totpActionCode" placeholder="输入验证码" />
    </t-dialog>

    <!-- Add Passkey Dialog -->
    <t-dialog
      v-model:visible="passkeyDialogVisible"
      header="添加 Passkey"
      :confirm-btn="{ content: '开始绑定', loading: passkeyWorking }"
      @confirm="handleRegisterPasskey"
    >
      <p class="dialog-tip">给当前设备或密码管理器起一个备注名：</p>
      <t-input v-model="newPasskeyName" placeholder="例如 MacBook Touch ID" />
    </t-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, reactive, watchEffect, onMounted } from 'vue';
import { useStore } from 'vuex';
import { MessagePlugin } from 'tdesign-vue-next';
import QRCode from 'qrcode';

import { key } from '$store';
import FaceUploader from '$components/face/FaceUploader.vue';
import {
  patchSelfInfo,
  getUserMFA,
  setupTotp,
  confirmTotp,
  regenerateRecoveryCodes,
  disableTotp,
  beginPasskeyRegister,
  finishPasskeyRegister,
  deletePasskey,
  type UserMFAStatus,
} from '$api/request';
import {
  isWebAuthnSupported,
  createPasskeyCredential,
} from '$utils/webauthn';

const store = useStore(key);

const selfInfo = computed(() => store.state.user.self);

const formData = reactive({
  username: selfInfo.value?.username ?? '',
  nickname: selfInfo.value?.nickname ?? '',
  self_info: selfInfo.value?.self_info ?? '',
});

const faceUploader = ref<InstanceType<typeof FaceUploader> | null>(null);
const editing = ref<boolean>(false);
const submitting = ref<boolean>(false);

// MFA state
const mfaLoading = ref<boolean>(false);
const mfaStatus = ref<UserMFAStatus | null>(null);
const passkeySupported = isWebAuthnSupported();

const totpSetupVisible = ref<boolean>(false);
const totpSecret = ref<string>('');
const totpQrDataUrl = ref<string>('');
const totpConfirmCode = ref<string>('');
const totpWorking = ref<boolean>(false);

const recoveryDialogVisible = ref<boolean>(false);
const recoveryCodes = ref<string[]>([]);

const totpActionVisible = ref<boolean>(false);
const totpActionMode = ref<'disable' | 'regen'>('disable');
const totpActionCode = ref<string>('');

const passkeyDialogVisible = ref<boolean>(false);
const newPasskeyName = ref<string>('My Passkey');
const passkeyWorking = ref<boolean>(false);

const fetchMFAStatus = async () => {
  mfaLoading.value = true;
  try {
    const res = await getUserMFA();
    if (!res.isErr) {
      mfaStatus.value = res.response.data;
    }
  } finally {
    mfaLoading.value = false;
  }
};

onMounted(() => {
  fetchMFAStatus();
});

watchEffect(() => {
  if (!selfInfo.value) {
    return;
  }
  if (!editing.value) {
    formData.nickname = selfInfo.value.nickname;
    formData.username = selfInfo.value.username;
    formData.self_info = selfInfo.value.self_info ?? '';
  }
});

const handleSubmit = async () => {
  let face_id: string | null;
  submitting.value = true;
  try {
    face_id = await faceUploader.value!.getImageUploader()!.doSubmit();
  } catch (e) {
    MessagePlugin.error('上传头像失败：' + JSON.stringify(e));
    submitting.value = false;
    return;
  }

  try {
    const res = await patchSelfInfo({
      self_info: formData.self_info,
      nickname: formData.nickname,
      face_id,
    });
    if (res.isErr) {
      MessagePlugin.error('编辑失败：' + JSON.stringify(res.response));
      return;
    }
  } catch (e) {
    MessagePlugin.error('编辑失败：' + JSON.stringify(e));
  }

  await store.dispatch('user/getSelfInfo');
  submitting.value = false;
  editing.value = false;
};

const switchEditing = () => {
  editing.value = !editing.value;
};

const handleStartTotpSetup = async () => {
  totpWorking.value = true;
  try {
    const res = await setupTotp();
    if (res.isErr) {
      MessagePlugin.error('初始化 TOTP 失败：' + res.response.msg);
      return;
    }
    totpSecret.value = res.response.data.secret;
    totpQrDataUrl.value = await QRCode.toDataURL(res.response.data.otpauth_url, {
      width: 200,
      margin: 1,
    });
    totpConfirmCode.value = '';
    totpSetupVisible.value = true;
  } catch (e) {
    MessagePlugin.error('初始化 TOTP 失败');
    console.error(e);
  } finally {
    totpWorking.value = false;
  }
};

const handleConfirmTotp = async () => {
  const code = totpConfirmCode.value.trim();
  if (!code) {
    MessagePlugin.warning('请输入 6 位动态码');
    return;
  }
  totpWorking.value = true;
  try {
    const res = await confirmTotp(code);
    if (res.isErr) {
      MessagePlugin.error('验证码错误：' + res.response.msg);
      return;
    }
    totpSetupVisible.value = false;
    recoveryCodes.value = res.response.data.recovery_codes;
    recoveryDialogVisible.value = true;
    MessagePlugin.success('已开启 TOTP 两步验证');
    await fetchMFAStatus();
  } finally {
    totpWorking.value = false;
  }
};

const openTotpAction = (mode: 'disable' | 'regen') => {
  totpActionMode.value = mode;
  totpActionCode.value = '';
  totpActionVisible.value = true;
};

const handleSubmitTotpAction = async () => {
  const code = totpActionCode.value.trim();
  if (!code) {
    MessagePlugin.warning('请输入验证码');
    return;
  }
  totpWorking.value = true;
  try {
    if (totpActionMode.value === 'disable') {
      const res = await disableTotp(code);
      if (res.isErr) {
        MessagePlugin.error('关闭失败：' + res.response.msg);
        return;
      }
      totpActionVisible.value = false;
      MessagePlugin.success('已关闭 TOTP 两步验证');
      await fetchMFAStatus();
    } else {
      const res = await regenerateRecoveryCodes(code);
      if (res.isErr) {
        MessagePlugin.error('重置失败：' + res.response.msg);
        return;
      }
      totpActionVisible.value = false;
      recoveryCodes.value = res.response.data.recovery_codes;
      recoveryDialogVisible.value = true;
      await fetchMFAStatus();
    }
  } finally {
    totpWorking.value = false;
  }
};

const copyRecoveryCodes = async () => {
  try {
    await navigator.clipboard.writeText(recoveryCodes.value.join('\n'));
    MessagePlugin.success('已复制到剪贴板');
  } catch {
    MessagePlugin.warning('复制失败，请手动选中复制');
  }
};

const handleRegisterPasskey = async () => {
  passkeyWorking.value = true;
  try {
    const beginRes = await beginPasskeyRegister();
    if (beginRes.isErr) {
      MessagePlugin.error('发起绑定失败：' + beginRes.response.msg);
      return;
    }
    const { challenge_token, options } = beginRes.response.data;
    const credential = await createPasskeyCredential(options);
    const finishRes = await finishPasskeyRegister(
      challenge_token,
      newPasskeyName.value.trim() || 'Passkey',
      credential
    );
    if (finishRes.isErr) {
      MessagePlugin.error('绑定 Passkey 失败：' + finishRes.response.msg);
      return;
    }
    passkeyDialogVisible.value = false;
    newPasskeyName.value = 'My Passkey';
    MessagePlugin.success('Passkey 绑定成功');
    await fetchMFAStatus();
  } catch (e: any) {
    MessagePlugin.error(e?.message || '绑定 Passkey 失败');
  } finally {
    passkeyWorking.value = false;
  }
};

const handleDeletePasskey = async (id: number) => {
  const res = await deletePasskey(id);
  if (res.isErr) {
    MessagePlugin.error('删除失败：' + res.response.msg);
    return;
  }
  MessagePlugin.success('已删除 Passkey');
  await fetchMFAStatus();
};
</script>

<style>
.form-wrapper {
  display: flex;
  align-items: center;
  flex-direction: column;
}

.form-row {
  display: flex;
  margin-bottom: 8px;
}

.title-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 18px;
  margin-bottom: 22px;
}

.security-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
}

.security-title {
  font-weight: 600;
  font-size: 15px;
  margin-bottom: 4px;
}

.security-desc {
  font-size: 13px;
  color: #666;
}

.security-actions {
  display: flex;
  gap: 8px;
  flex-shrink: 0;
}

.passkey-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
}

.passkey-name {
  font-weight: 500;
}

.passkey-meta {
  font-size: 12px;
  color: #888;
}

.dialog-body {
  display: flex;
  flex-direction: column;
}

.dialog-tip {
  font-size: 13px;
  color: #555;
  margin: 0 0 12px;
}

.qr-box {
  display: flex;
  justify-content: center;
  margin-bottom: 12px;
}

.recovery-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
  background: #f5f7fa;
  padding: 12px;
  border-radius: 6px;
}

.recovery-code {
  font-family: monospace;
  font-size: 14px;
  text-align: center;
  padding: 4px;
  background: #fff;
  border-radius: 4px;
}
</style>
