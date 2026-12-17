import JSEncrypt from 'jsencrypt';
import { getCryptoRsa } from '$api/request';
import type { LocalStorageRsa } from '$typings/crypto';
import { safeGetStorage, safeSetStorage } from './local-storage';

export async function digestSha256(content: string): Promise<string> {
  const msgUint8 = new TextEncoder().encode(content);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgUint8);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function getRsaFromLocalStorage() {
  const rsaInfo = safeGetStorage<LocalStorageRsa>('rsa_info');
  if (
    rsaInfo &&
    Date.now() / 1000 - rsaInfo.write_at < rsaInfo.data.expires - 60
  ) {
    return rsaInfo;
  }
  const rsaRes = await getCryptoRsa();
  if (rsaRes.isErr) {
    throw rsaRes.response;
  }
  safeSetStorage<LocalStorageRsa>('rsa_info', {
    write_at: Date.now() / 1000,
    data: rsaRes.response.data,
  });
  return rsaRes.response;
}

export async function encryptPassword(plainPassword: string): Promise<{
  encrypted: string;
  rsaToken: string;
}> {
  const rsaRes = await getRsaFromLocalStorage();
  const rsa = new JSEncrypt();
  rsa.setPublicKey(rsaRes.data.public_key);
  const digest = await digestSha256(plainPassword);
  const encrypted = rsa.encrypt(digest);
  if (!encrypted) {
    throw new Error('密码加密失败，请刷新页面后重试');
  }
  return { encrypted, rsaToken: rsaRes.data.token };
}

export async function encryptPasswordPair(
  oldPassword: string,
  newPassword: string
): Promise<{
  oldEncrypted: string;
  newEncrypted: string;
  rsaToken: string;
}> {
  const rsaRes = await getRsaFromLocalStorage();
  const rsa = new JSEncrypt();
  rsa.setPublicKey(rsaRes.data.public_key);
  const [oldDigest, newDigest] = await Promise.all([
    digestSha256(oldPassword),
    digestSha256(newPassword),
  ]);
  const oldEncrypted = rsa.encrypt(oldDigest);
  const newEncrypted = rsa.encrypt(newDigest);
  if (!oldEncrypted || !newEncrypted) {
    throw new Error('密码加密失败，请刷新页面后重试');
  }
  return {
    oldEncrypted,
    newEncrypted,
    rsaToken: rsaRes.data.token,
  };
}
