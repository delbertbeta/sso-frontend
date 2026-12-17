const baseHost = API_END_POINT;
const basePrefix = '/api';

const getFullUrl = (suffix: string) => baseHost + basePrefix + suffix;

export const apiUrl = {
  crypto: {
    rsa: getFullUrl('/crypto/rsa'),
  },
  auth: {
    register: getFullUrl('/auth/register'),
    login: getFullUrl('/auth/login'),
    login2faTotp: getFullUrl('/auth/login/2fa/totp'),
    login2faPasskeyBegin: getFullUrl('/auth/login/2fa/passkey/begin'),
    login2faPasskeyFinish: getFullUrl('/auth/login/2fa/passkey/finish'),
    passkeyLoginBegin: getFullUrl('/auth/passkey/login/begin'),
    passkeyLoginFinish: getFullUrl('/auth/passkey/login/finish'),
    logout: getFullUrl('/auth/logout'),
  },
  oidc: {
    authorize: getFullUrl('/oidc/authorize'),
    client: getFullUrl('/oidc/client'),
  },
  user: {
    self: getFullUrl('/user'),
    password: getFullUrl('/user/password'),
    mfa: getFullUrl('/user/mfa'),
    totpSetup: getFullUrl('/user/mfa/totp/setup'),
    totpConfirm: getFullUrl('/user/mfa/totp/confirm'),
    totpRecoveryCodes: getFullUrl('/user/mfa/totp/recovery-codes'),
    totp: getFullUrl('/user/mfa/totp'),
    passkeyRegisterBegin: getFullUrl('/user/mfa/passkey/register/begin'),
    passkeyRegisterFinish: getFullUrl('/user/mfa/passkey/register/finish'),
    passkey: getFullUrl('/user/mfa/passkey'),
    grants: getFullUrl('/user/grants'),
    activity: getFullUrl('/user/activity'),
    apiKeys: getFullUrl('/user/api-keys'),
  },
  image: getFullUrl('/image'),
  application: getFullUrl('/application'),
};
