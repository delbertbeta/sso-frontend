<template>
  <div class="container">
    <t-card :loading="loading" class="consent-card" header-bordered>
      <div v-if="errorMsg" class="card-content">
        <h1 class="title">授权请求无效</h1>
        <p class="description">{{ errorMsg }}</p>
      </div>
      <div v-else-if="app" class="card-content">
        <t-avatar :image="app.icon_url" :alt="app.name" size="80px" />
        <h1 class="title">授权请求</h1>
        <p class="app-name">{{ app.name }}</p>
        <p v-if="app.description" class="app-desc">{{ app.description }}</p>
        <p class="description">此应用请求以下权限：</p>
        <t-list :split="false" class="scope-list">
          <t-list-item v-for="s in scopes" :key="s">{{ s }}</t-list-item>
        </t-list>
      </div>
      <template v-if="app && !errorMsg" #footer>
        <div class="button-group">
          <t-button theme="primary" :loading="submitting" @click="handleConsent"
            >同意授权</t-button
          >
          <t-button theme="default" :disabled="submitting" @click="handleDeny"
            >拒绝</t-button
          >
        </div>
      </template>
    </t-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { MessagePlugin } from 'tdesign-vue-next';
import { getOidcClient, authorizeOidc, type OidcClientInfo } from '$api/request';

const route = useRoute();
const app = ref<OidcClientInfo | null>(null);
const scopes = ref<string[]>([]);
const loading = ref<boolean>(true);
const submitting = ref<boolean>(false);
const errorMsg = ref<string>('');

const getQueryParams = () => {
  const query = route.query;
  return {
    clientId: (query.client_id as string) || '',
    scope: (query.scope as string) || 'openid',
    state: (query.state as string) || '',
    redirectUri: (query.redirect_uri as string) || '',
    responseType: (query.response_type as string) || 'code',
    nonce: (query.nonce as string) || '',
    codeChallenge: (query.code_challenge as string) || '',
    codeChallengeMethod: (query.code_challenge_method as string) || '',
  };
};

onMounted(async () => {
  const { clientId, redirectUri, scope } = getQueryParams();
  if (!clientId || !redirectUri) {
    errorMsg.value = '缺少必要的 client_id 或 redirect_uri 参数';
    loading.value = false;
    return;
  }

  try {
    const res = await getOidcClient(clientId);
    if (!res.isErr) {
      app.value = res.response.data;
    } else {
      errorMsg.value = res.response.msg || '无法获取应用信息';
    }
  } catch (error) {
    console.error('Failed to fetch application info:', error);
    errorMsg.value = '网络错误，无法获取应用信息';
  } finally {
    loading.value = false;
  }

  scopes.value = scope
    .split(/\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
});

const handleConsent = async () => {
  const params = getQueryParams();
  submitting.value = true;
  try {
    const response = await authorizeOidc({
      client_id: params.clientId,
      scope: params.scope,
      state: params.state,
      redirect_uri: params.redirectUri,
      response_type: params.responseType,
      nonce: params.nonce,
      code_challenge: params.codeChallenge,
      code_challenge_method: params.codeChallengeMethod,
    });
    if (!response.isErr && response.response.data.redirect_to) {
      window.location.href = response.response.data.redirect_to;
      return;
    }
    if (response.isErr) {
      MessagePlugin.error('授权失败：' + response.response.msg);
    }
  } catch (error) {
    console.error('Authorization failed:', error);
    MessagePlugin.error('授权请求失败，请重试');
  } finally {
    submitting.value = false;
  }
};

const handleDeny = () => {
  const { redirectUri, state } = getQueryParams();
  if (redirectUri) {
    const target = new URL(redirectUri);
    target.searchParams.set('error', 'access_denied');
    if (state) {
      target.searchParams.set('state', state);
    }
    window.location.href = target.toString();
  }
};
</script>

<style scoped>
.container {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100vh;
  background-color: #f0f2f5;
}

.consent-card {
  max-width: 420px;
  width: 100%;
}

.card-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 1rem 0;
}

.title {
  font-size: 1.5rem;
  margin-top: 1rem;
  margin-bottom: 0.5rem;
}

.app-name {
  font-size: 1.2rem;
  font-weight: bold;
  margin-bottom: 0.5rem;
}

.app-desc {
  color: #666;
  font-size: 0.9rem;
  margin-bottom: 1rem;
}

.description {
  margin-bottom: 1rem;
}

.scope-list {
  margin-bottom: 1rem;
  text-align: left;
  display: inline-block;
  padding: 0;
}

.button-group {
  display: flex;
  justify-content: center;
  gap: 1rem;
  width: 100%;
}
</style>
