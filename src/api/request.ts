import type { Rsa } from '$typings/crypto';
import type { User } from '$typings/user';
import {
  ErrorResult,
  ErrResponse,
  OkResponse,
  SuccessResult,
} from '$typings/response';
import { apiUrl } from './url';
import { PostImageRes } from '$typings/image';
import { AppListRes, AppWithSecrets, CreateAppSecretRes } from '$typings/app';

export interface LoginResData {
  requires_2fa?: boolean;
  mfa_token?: string;
  methods?: string[];
}

export interface PasskeyItem {
  id: number;
  name: string;
  created_at: string;
  last_used_at: string | null;
}

export interface UserMFAStatus {
  totp_enabled: boolean;
  recovery_codes_remaining: number;
  passkeys: PasskeyItem[];
}

export interface OidcClientInfo {
  id: string;
  name: string;
  icon_url?: string;
  description?: string;
  homepage_url: string;
}

const decorateResponse = async <O, E>(res: Response) => {
  const resObj = await res.json();
  if (resObj.code === 0) {
    return {
      response: resObj as O,
      isErr: false,
    } as SuccessResult<O>;
  } else {
    return {
      response: resObj as E,
      isErr: true,
    } as ErrorResult<E>;
  }
};

const post = async <O, E>(url: string, data: any) => {
  const res = await fetch(url, {
    method: 'POST',
    mode: 'cors',
    redirect: 'follow',
    credentials: 'include',
    body: JSON.stringify(data),
    headers: {
      'content-type': 'application/json',
    },
  });
  return decorateResponse<O, E>(res);
};

const patch = async <O, E>(url: string, data: any) => {
  const res = await fetch(url, {
    method: 'PATCH',
    mode: 'cors',
    redirect: 'follow',
    credentials: 'include',
    body: JSON.stringify(data),
    headers: {
      'content-type': 'application/json',
    },
  });
  return decorateResponse<O, E>(res);
};

const del = async <O, E>(url: string, data?: any) => {
  const res = await fetch(url, {
    method: 'DELETE',
    mode: 'cors',
    redirect: 'follow',
    credentials: 'include',
    body: data !== undefined ? JSON.stringify(data) : undefined,
    headers:
      data !== undefined ? { 'content-type': 'application/json' } : undefined,
  });
  return decorateResponse<O, E>(res);
};

const get = async <O, E>(url: string) => {
  const res = await fetch(url, {
    method: 'GET',
    credentials: 'include',
    mode: 'cors',
    redirect: 'follow',
  });
  return decorateResponse<O, E>(res);
};

export const getCryptoRsa = () => {
  return get<OkResponse<Rsa>, ErrResponse>(apiUrl.crypto.rsa);
};

export const submitRegister = (form: any) => {
  return post<OkResponse<{}>, ErrResponse>(apiUrl.auth.register, form);
};

export const submitLogin = (form: any) => {
  return post<OkResponse<LoginResData>, ErrResponse>(apiUrl.auth.login, form);
};

export const submitLogin2faTotp = (mfa_token: string, code: string) => {
  return post<OkResponse<{}>, ErrResponse>(apiUrl.auth.login2faTotp, {
    mfa_token,
    code,
  });
};

export const beginLogin2faPasskey = (mfa_token: string) => {
  return post<
    OkResponse<{ challenge_token: string; options: any }>,
    ErrResponse
  >(apiUrl.auth.login2faPasskeyBegin, { mfa_token });
};

export const finishLogin2faPasskey = (
  challenge_token: string,
  credential: any
) => {
  return post<OkResponse<{}>, ErrResponse>(apiUrl.auth.login2faPasskeyFinish, {
    challenge_token,
    credential,
  });
};

export const beginPasskeyLogin = () => {
  return post<
    OkResponse<{ challenge_token: string; options: any }>,
    ErrResponse
  >(apiUrl.auth.passkeyLoginBegin, {});
};

export const finishPasskeyLogin = (
  challenge_token: string,
  credential: any
) => {
  return post<OkResponse<{}>, ErrResponse>(apiUrl.auth.passkeyLoginFinish, {
    challenge_token,
    credential,
  });
};

export const logout = () => {
  return post<OkResponse<{}>, ErrResponse>(apiUrl.auth.logout, {});
};

export const getSelfInfo = () => {
  return get<OkResponse<User>, ErrResponse>(apiUrl.user.self);
};

export const patchSelfInfo = (form: any) => {
  return patch<OkResponse<{}>, ErrResponse>(apiUrl.user.self, form);
};

export const patchUserPassword = (data: {
  old_password: string;
  new_password: string;
  rsa_token: string;
}) => {
  return patch<OkResponse<{}>, ErrResponse>(apiUrl.user.password, data);
};

export const getUserMFA = () => {
  return get<OkResponse<UserMFAStatus>, ErrResponse>(apiUrl.user.mfa);
};

export const setupTotp = () => {
  return post<OkResponse<{ secret: string; otpauth_url: string }>, ErrResponse>(
    apiUrl.user.totpSetup,
    {}
  );
};

export const confirmTotp = (code: string) => {
  return post<OkResponse<{ recovery_codes: string[] }>, ErrResponse>(
    apiUrl.user.totpConfirm,
    { code }
  );
};

export const regenerateRecoveryCodes = (code: string) => {
  return post<OkResponse<{ recovery_codes: string[] }>, ErrResponse>(
    apiUrl.user.totpRecoveryCodes,
    { code }
  );
};

export const disableTotp = (code: string) => {
  return del<OkResponse<{}>, ErrResponse>(apiUrl.user.totp, { code });
};

export const beginPasskeyRegister = () => {
  return post<
    OkResponse<{ challenge_token: string; options: any }>,
    ErrResponse
  >(apiUrl.user.passkeyRegisterBegin, {});
};

export const finishPasskeyRegister = (
  challenge_token: string,
  name: string,
  credential: any
) => {
  return post<OkResponse<{ passkey: PasskeyItem }>, ErrResponse>(
    apiUrl.user.passkeyRegisterFinish,
    { challenge_token, name, credential }
  );
};

export const deletePasskey = (id: number) => {
  return del<OkResponse<{}>, ErrResponse>(`${apiUrl.user.passkey}/${id}`);
};

export const postImage = (extension: string) => {
  return post<OkResponse<PostImageRes>, ErrResponse>(apiUrl.image, {
    image_type: extension,
  });
};

export const patchImage = (imageId: string) => {
  return patch<OkResponse<{}>, ErrResponse>(`${apiUrl.image}/${imageId}`, '');
};

export const getAppList = () => {
  return get<OkResponse<AppListRes>, ErrResponse>(apiUrl.application);
};

export const createApp = (form: any) => {
  return post<OkResponse<{}>, ErrResponse>(apiUrl.application, form);
};

export const patchApp = (applicationId: string, form: any) => {
  return patch<OkResponse<{}>, ErrResponse>(
    `${apiUrl.application}/${applicationId}`,
    form
  );
};

export const getSingleApp = (applicationId: string) => {
  return get<OkResponse<AppWithSecrets>, ErrResponse>(
    `${apiUrl.application}/${applicationId}`
  );
};

export const createAppSecret = (applicationId: string) => {
  return post<OkResponse<CreateAppSecretRes>, ErrResponse>(
    `${apiUrl.application}/${applicationId}/secrets`,
    {}
  );
};

export const getAppSecrets = (applicationId: string) => {
  return get<
    OkResponse<Pick<AppWithSecrets, 'application_secrets'>>,
    ErrResponse
  >(`${apiUrl.application}/${applicationId}/secrets`);
};

export const getOidcClient = (clientId: string) => {
  return get<OkResponse<OidcClientInfo>, ErrResponse>(
    `${apiUrl.oidc.client}/${clientId}`
  );
};

export const authorizeOidc = (form: any) => {
  return post<OkResponse<{ redirect_to: string }>, ErrResponse>(
    apiUrl.oidc.authorize,
    form
  );
};
