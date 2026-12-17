export const isWebAuthnSupported = (): boolean =>
  typeof window !== 'undefined' &&
  typeof window.PublicKeyCredential !== 'undefined' &&
  typeof navigator.credentials !== 'undefined';

export const base64urlToBuffer = (b64url: string): ArrayBuffer => {
  const pad = '='.repeat((4 - (b64url.length % 4)) % 4);
  const b64 = (b64url + pad).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(b64);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) {
    bytes[i] = raw.charCodeAt(i);
  }
  return bytes.buffer;
};

export const bufferToBase64url = (buf: ArrayBuffer | Uint8Array): string => {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

export const createPasskeyCredential = async (optionsPayload: any) => {
  const pubKey = { ...optionsPayload.publicKey };
  pubKey.challenge = base64urlToBuffer(pubKey.challenge);
  pubKey.user = {
    ...pubKey.user,
    id: base64urlToBuffer(pubKey.user.id),
  };
  if (Array.isArray(pubKey.excludeCredentials)) {
    pubKey.excludeCredentials = pubKey.excludeCredentials.map((c: any) => ({
      ...c,
      id: base64urlToBuffer(c.id),
    }));
  }

  const cred = (await navigator.credentials.create({
    publicKey: pubKey,
  })) as PublicKeyCredential | null;
  if (!cred) {
    throw new Error('已取消 Passkey 注册');
  }
  const resp = cred.response as AuthenticatorAttestationResponse;
  return {
    id: cred.id,
    rawId: bufferToBase64url(cred.rawId),
    type: cred.type,
    authenticatorAttachment: (cred as any).authenticatorAttachment,
    response: {
      attestationObject: bufferToBase64url(resp.attestationObject),
      clientDataJSON: bufferToBase64url(resp.clientDataJSON),
      transports:
        typeof resp.getTransports === 'function' ? resp.getTransports() : [],
    },
  };
};

export const getPasskeyAssertion = async (optionsPayload: any) => {
  const pubKey = { ...optionsPayload.publicKey };
  pubKey.challenge = base64urlToBuffer(pubKey.challenge);
  if (Array.isArray(pubKey.allowCredentials)) {
    pubKey.allowCredentials = pubKey.allowCredentials.map((c: any) => ({
      ...c,
      id: base64urlToBuffer(c.id),
    }));
  }

  const cred = (await navigator.credentials.get({
    publicKey: pubKey,
  })) as PublicKeyCredential | null;
  if (!cred) {
    throw new Error('已取消 Passkey 验证');
  }
  const resp = cred.response as AuthenticatorAssertionResponse;
  return {
    id: cred.id,
    rawId: bufferToBase64url(cred.rawId),
    type: cred.type,
    authenticatorAttachment: (cred as any).authenticatorAttachment,
    response: {
      authenticatorData: bufferToBase64url(resp.authenticatorData),
      clientDataJSON: bufferToBase64url(resp.clientDataJSON),
      signature: bufferToBase64url(resp.signature),
      userHandle: resp.userHandle ? bufferToBase64url(resp.userHandle) : null,
    },
  };
};
