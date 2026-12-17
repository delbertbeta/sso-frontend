export interface OidcRequestParams {
  response_type: string;
  client_id: string;
  redirect_uri: string;
  scope?: string;
  state?: string;
  nonce?: string;
  code_challenge?: string;
  code_challenge_method?: string;
}

const OIDC_STORAGE_KEY = 'oidc_request';

export function captureOidcRequestFromSearch(
  searchParams: URLSearchParams
): OidcRequestParams | null {
  const response_type = searchParams.get('response_type');
  const client_id = searchParams.get('client_id');
  const redirect_uri = searchParams.get('redirect_uri');
  if (!response_type || !client_id || !redirect_uri) {
    return null;
  }
  const params: OidcRequestParams = {
    response_type,
    client_id,
    redirect_uri,
  };
  const optionalKeys = [
    'scope',
    'state',
    'nonce',
    'code_challenge',
    'code_challenge_method',
  ] as const;
  for (const key of optionalKeys) {
    const val = searchParams.get(key);
    if (val) params[key] = val;
  }
  try {
    sessionStorage.setItem(OIDC_STORAGE_KEY, JSON.stringify(params));
  } catch {
    // ignore storage errors
  }
  return params;
}

export function saveOidcConsentSearch(searchParams: URLSearchParams) {
  const client_id = searchParams.get('client_id');
  if (!client_id) return;
  const obj: Record<string, string> = {};
  searchParams.forEach((v, k) => {
    obj[k] = v;
  });
  try {
    sessionStorage.setItem(OIDC_STORAGE_KEY, JSON.stringify(obj));
  } catch {
    // ignore
  }
}

export function consumeOidcRequest(): Record<string, string> | null {
  try {
    const raw = sessionStorage.getItem(OIDC_STORAGE_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(OIDC_STORAGE_KEY);
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return parsed as Record<string, string>;
    }
  } catch {
    // ignore
  }
  return null;
}

export const SCOPE_DESCRIPTIONS: Record<
  string,
  { title: string; description: string }
> = {
  openid: {
    title: '基础身份标识',
    description: '确认你的账号身份（OpenID）',
  },
  profile: {
    title: '个人公开资料',
    description: '读取你的昵称、头像与个人签名',
  },
  email: {
    title: '电子邮箱地址',
    description: '读取你账号绑定的邮箱地址',
  },
  offline_access: {
    title: '保持登录状态',
    description: '在你离线时刷新访问凭证',
  },
};
