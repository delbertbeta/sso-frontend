import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, KeyRound, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';

import { useAuth } from '@/context/auth-context';
import { Button } from '@/components/ui/button';
import {
  FieldError,
  Input,
  Label,
  PasswordInput,
} from '@/components/ui/input';
import { cn } from '@/lib/utils';
import {
  beginLogin2faPasskey,
  beginPasskeyLogin,
  finishLogin2faPasskey,
  finishPasskeyLogin,
  submitLogin,
  submitLogin2faTotp,
} from '$api/request';
import { encryptPassword } from '$utils/crypto';
import { getPasskeyAssertion, isWebAuthnSupported } from '$utils/webauthn';
import { captureOidcRequestFromSearch, consumeOidcRequest } from '$utils/oidc';
import { processRedirectQuery } from '$utils/url';
import { safeDeleteStorage, safeGetStorage } from '$utils/local-storage';
import type { LastPath } from '$typings/path';

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

interface LoginFieldErrors {
  username?: string;
  password?: string;
}

export function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { refreshUser } = useAuth();
  const reduceMotion = useReducedMotion();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<LoginFieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [shake, setShake] = useState(false);

  const [mfaStep, setMfaStep] = useState(false);
  const [mfaToken, setMfaToken] = useState('');
  const [mfaMethods, setMfaMethods] = useState<string[]>([]);
  const [mfaCode, setMfaCode] = useState('');
  const [mfaError, setMfaError] = useState('');

  const [passkeyLoading, setPasskeyLoading] = useState(false);
  const passkeySupported = isWebAuthnSupported();

  const triggerShake = useCallback(() => {
    setShake(false);
    requestAnimationFrame(() => setShake(true));
  }, []);

  const resetMfaStep = useCallback(() => {
    setMfaStep(false);
    setMfaToken('');
    setMfaMethods([]);
    setMfaCode('');
    setMfaError('');
  }, []);

  const handleRedirect = useCallback(() => {
    const oidc = consumeOidcRequest();
    if (oidc) {
      navigate(
        {
          pathname: '/oidc/consent',
          search: new URLSearchParams(oidc).toString(),
        },
        { replace: true }
      );
      return;
    }

    if (processRedirectQuery(searchParams)) {
      return;
    }

    const lastPath = safeGetStorage<LastPath>('last_path')?.path;
    safeDeleteStorage('last_path');
    const target = lastPath && !lastPath.startsWith('/auth') ? lastPath : '/';
    navigate(target, { replace: true });
  }, [navigate, searchParams]);

  useEffect(() => {
    captureOidcRequestFromSearch(searchParams);

    let cancelled = false;
    void refreshUser({ silent: true }).then((currentUser) => {
      if (!cancelled && currentUser) {
        handleRedirect();
      }
    });

    return () => {
      cancelled = true;
    };
  }, [searchParams, refreshUser, handleRedirect]);

  const handlePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedUsername = username.trim();
    const errors: LoginFieldErrors = {};

    if (!trimmedUsername) {
      errors.username = '请输入 ID';
    } else if (trimmedUsername.length > 24) {
      errors.username = 'ID 长度需在 1–24 个字符之间';
    }

    if (!password) {
      errors.password = '请输入密码';
    }

    if (errors.username || errors.password) {
      setFieldErrors(errors);
      triggerShake();
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const { encrypted, rsaToken } = await encryptPassword(password);
      const res = await submitLogin({
        username: trimmedUsername,
        password: encrypted,
        rsa_token: rsaToken,
      });

      if (!res.isErr) {
        const data = res.response.data;
        if (data?.requires_2fa && data.mfa_token) {
          setMfaToken(data.mfa_token);
          setMfaMethods(data.methods?.length ? data.methods : ['totp']);
          setMfaCode('');
          setMfaError('');
          setMfaStep(true);
          return;
        }
        toast.success('登录成功');
        await refreshUser({ silent: true });
        handleRedirect();
      } else {
        if (res.response.code === 104) {
          toast.error('ID 或密码错误，请检查后重试');
        } else {
          toast.error(`登录失败：${res.response.msg}`);
        }
        triggerShake();
      }
    } catch (err) {
      const msg =
        err instanceof Error && err.message ? err.message : '登录失败，请重试';
      toast.error(msg);
      triggerShake();
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyTotp = async (e: FormEvent) => {
    e.preventDefault();
    const code = mfaCode.trim();
    if (!code) {
      setMfaError('请输入验证码或恢复码');
      triggerShake();
      return;
    }

    setMfaError('');
    setSubmitting(true);

    try {
      const res = await submitLogin2faTotp(mfaToken, code);
      if (!res.isErr) {
        toast.success('登录成功');
        await refreshUser({ silent: true });
        handleRedirect();
      } else if (res.response.code === 113) {
        toast.error('验证会话已过期，请重新输入账号密码');
        resetMfaStep();
      } else {
        const msg = res.response.msg || '验证码错误，请重试';
        setMfaError(msg);
        toast.error(msg);
        triggerShake();
      }
    } catch {
      toast.error('验证失败，请重试');
      triggerShake();
    } finally {
      setSubmitting(false);
    }
  };

  const handle2faPasskey = async () => {
    setPasskeyLoading(true);
    try {
      const beginRes = await beginLogin2faPasskey(mfaToken);
      if (beginRes.isErr) {
        if (beginRes.response.code === 113) {
          toast.error('验证会话已过期，请重新输入账号密码');
          resetMfaStep();
        } else {
          toast.error(`发起 Passkey 验证失败：${beginRes.response.msg}`);
        }
        return;
      }

      const { challenge_token, options } = beginRes.response.data;
      const credential = await getPasskeyAssertion(options);
      const finishRes = await finishLogin2faPasskey(
        challenge_token,
        credential
      );

      if (!finishRes.isErr) {
        toast.success('登录成功');
        await refreshUser({ silent: true });
        handleRedirect();
      } else if (finishRes.response.code === 113) {
        toast.error('验证会话已过期，请重新输入账号密码');
        resetMfaStep();
      } else {
        toast.error(`Passkey 验证失败：${finishRes.response.msg}`);
      }
    } catch (err) {
      const msg =
        err instanceof DOMException && err.name === 'NotAllowedError'
          ? '已取消 Passkey 验证'
          : err instanceof Error && err.message
            ? err.message
            : 'Passkey 验证失败';
      toast.error(msg);
    } finally {
      setPasskeyLoading(false);
    }
  };

  const handlePasswordlessPasskey = async () => {
    setPasskeyLoading(true);
    try {
      const beginRes = await beginPasskeyLogin();
      if (beginRes.isErr) {
        toast.error(`发起 Passkey 登录失败：${beginRes.response.msg}`);
        return;
      }

      const { challenge_token, options } = beginRes.response.data;
      const credential = await getPasskeyAssertion(options);
      const finishRes = await finishPasskeyLogin(challenge_token, credential);

      if (!finishRes.isErr) {
        toast.success('登录成功');
        await refreshUser({ silent: true });
        handleRedirect();
      } else {
        toast.error(`Passkey 登录失败：${finishRes.response.msg}`);
      }
    } catch (err) {
      const msg =
        err instanceof DOMException && err.name === 'NotAllowedError'
          ? '已取消 Passkey 登录'
          : err instanceof Error && err.message
            ? err.message
            : 'Passkey 登录失败';
      toast.error(msg);
    } finally {
      setPasskeyLoading(false);
    }
  };

  const showTotpForm = mfaMethods.includes('totp');
  const showPasskey2fa = mfaMethods.includes('passkey') && passkeySupported;

  return (
    <AnimatePresence mode="wait" initial={false}>
      {mfaStep ? (
        <motion.div
          key="mfa"
          initial={
            reduceMotion
              ? { opacity: 0 }
              : { opacity: 0, transform: 'translateX(12px)' }
          }
          animate={
            reduceMotion
              ? { opacity: 1 }
              : { opacity: 1, transform: 'translateX(0px)' }
          }
          exit={
            reduceMotion
              ? { opacity: 0 }
              : { opacity: 0, transform: 'translateX(-12px)' }
          }
          transition={{ duration: 0.18, ease: EASE_OUT }}
        >
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                <ShieldCheck className="h-4 w-4" strokeWidth={1.85} />
              </span>
              <h1 className="text-lg font-semibold tracking-tight text-foreground">
                两步验证
              </h1>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={resetMfaStep}
              disabled={submitting || passkeyLoading}
              className="-mr-2 gap-1 text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              返回登录
            </Button>
          </div>

          <p className="mb-5 text-sm leading-relaxed text-muted-foreground">
            请输入验证器 App 的 6 位动态码，或使用一次性恢复码完成登录。
          </p>

          {showTotpForm && (
            <form onSubmit={handleVerifyTotp} noValidate className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="mfa-code" required>
                  验证码 / 恢复码
                </Label>
                <Input
                  id="mfa-code"
                  name="code"
                  value={mfaCode}
                  onChange={(e) => {
                    setMfaCode(e.target.value);
                    if (mfaError) setMfaError('');
                  }}
                  placeholder="例如 123456 或 XXXX-XXXX"
                  autoComplete="one-time-code"
                  autoFocus
                  error={Boolean(mfaError)}
                  className="font-mono tracking-wider"
                />
                <FieldError message={mfaError} />
              </div>

              <Button
                type="submit"
                loading={submitting}
                disabled={passkeyLoading}
                onAnimationEnd={() => setShake(false)}
                className={cn('w-full', shake && 'animate-shake')}
              >
                验证并登录
              </Button>
            </form>
          )}

          {showPasskey2fa && (
            <>
              {showTotpForm && (
                <div className="relative my-5 flex items-center">
                  <div className="flex-1 border-t border-border" />
                  <span className="px-3 text-xs text-muted-foreground">或</span>
                  <div className="flex-1 border-t border-border" />
                </div>
              )}
              <Button
                type="button"
                variant="outline"
                loading={passkeyLoading}
                disabled={submitting}
                onClick={handle2faPasskey}
                className="w-full gap-2"
              >
                <KeyRound className="h-4 w-4" strokeWidth={1.75} />
                使用 Passkey 验证
              </Button>
            </>
          )}
        </motion.div>
      ) : (
        <motion.div
          key="credentials"
          initial={
            reduceMotion
              ? { opacity: 0 }
              : { opacity: 0, transform: 'translateX(-12px)' }
          }
          animate={
            reduceMotion
              ? { opacity: 1 }
              : { opacity: 1, transform: 'translateX(0px)' }
          }
          exit={
            reduceMotion
              ? { opacity: 0 }
              : { opacity: 0, transform: 'translateX(12px)' }
          }
          transition={{ duration: 0.18, ease: EASE_OUT }}
        >
          <div className="mb-5">
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              欢迎回来
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              使用你的 PrimeSSO 账号继续
            </p>
          </div>

          <form
            onSubmit={handlePasswordSubmit}
            noValidate
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="login-username" required>
                ID
              </Label>
              <Input
                id="login-username"
                name="username"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  if (fieldErrors.username) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      username: undefined,
                    }));
                  }
                }}
                placeholder="请输入你的 ID"
                autoComplete="username"
                maxLength={24}
                error={Boolean(fieldErrors.username)}
              />
              <FieldError message={fieldErrors.username} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="login-password" required>
                密码
              </Label>
              <PasswordInput
                id="login-password"
                name="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      password: undefined,
                    }));
                  }
                }}
                placeholder="请输入密码"
                autoComplete="current-password"
                error={Boolean(fieldErrors.password)}
              />
              <FieldError message={fieldErrors.password} />
            </div>

            <Button
              type="submit"
              loading={submitting}
              disabled={passkeyLoading}
              onAnimationEnd={() => setShake(false)}
              className={cn('mt-2 w-full', shake && 'animate-shake')}
            >
              登录
            </Button>
          </form>

          {passkeySupported && (
            <>
              <div className="relative my-5 flex items-center">
                <div className="flex-1 border-t border-border" />
                <span className="px-3 text-xs text-muted-foreground">或</span>
                <div className="flex-1 border-t border-border" />
              </div>

              <Button
                type="button"
                variant="outline"
                loading={passkeyLoading}
                disabled={submitting}
                onClick={handlePasswordlessPasskey}
                className="w-full gap-2"
              >
                <KeyRound className="h-4 w-4" strokeWidth={1.75} />
                使用 Passkey 一键登录
              </Button>
            </>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
