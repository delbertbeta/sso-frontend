import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import dayjs from 'dayjs';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  Fingerprint,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  beginPasskeyRegister,
  confirmTotp,
  deletePasskey,
  disableTotp,
  finishPasskeyRegister,
  getUserMFA,
  regenerateRecoveryCodes,
  setupTotp,
  type UserMFAStatus,
} from '$api/request';
import { createPasskeyCredential, isWebAuthnSupported } from '$utils/webauthn';
import { BlurFade } from '@/components/magicui/blur-fade';
import { Ripple } from '@/components/magicui/ripple';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CopyButton } from '@/components/ui/copy-button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { FieldError, Input, Label } from '@/components/ui/input';
import { OtpInput } from '@/components/ui/otp-input';
import { Skeleton } from '@/components/ui/skeleton';

type TotpVerifyMode = 'regenerate' | 'disable';

interface TotpSetupState {
  secret: string;
  qrDataUrl: string;
}

export function MfaTab() {
  const [mfa, setMfa] = useState<UserMFAStatus | null>(null);
  const [loading, setLoading] = useState(true);

  // TOTP setup dialog
  const [settingUpTotp, setSettingUpTotp] = useState(false);
  const [setupState, setSetupState] = useState<TotpSetupState | null>(null);
  const [setupOpen, setSetupOpen] = useState(false);
  const [setupCode, setSetupCode] = useState('');
  const [setupError, setSetupError] = useState('');
  const [confirmingTotp, setConfirmingTotp] = useState(false);

  // TOTP verify dialog (regenerate / disable)
  const [verifyMode, setVerifyMode] = useState<TotpVerifyMode>('regenerate');
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [verifyCode, setVerifyCode] = useState('');
  const [verifyError, setVerifyError] = useState('');
  const [verifying, setVerifying] = useState(false);

  // Recovery codes dialog
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const [copiedAll, setCopiedAll] = useState(false);
  const recoveryTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (recoveryTimerRef.current !== null) {
        window.clearTimeout(recoveryTimerRef.current);
      }
    };
  }, []);

  const openRecoveryDialogAfterClose = (codes: string[]) => {
    setRecoveryCodes(codes);
    setCopiedAll(false);
    if (recoveryTimerRef.current !== null) {
      window.clearTimeout(recoveryTimerRef.current);
    }
    // Wait for the previous Radix Dialog exit animation (150ms) so overlays & focus scopes never overlap
    recoveryTimerRef.current = window.setTimeout(() => {
      recoveryTimerRef.current = null;
      setRecoveryOpen(true);
    }, 220);
  };

  // Passkey dialogs & inline delete
  const webAuthnSupported = isWebAuthnSupported();
  const [addPasskeyOpen, setAddPasskeyOpen] = useState(false);
  const [passkeyName, setPasskeyName] = useState('My Passkey');
  const [addingPasskey, setAddingPasskey] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const loadMfa = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await getUserMFA();
      if (res.isErr) {
        if (!silent) {
          toast.error(res.response.msg || '获取多因素认证状态失败');
        }
        return;
      }
      setMfa(res.response.data);
    } catch {
      if (!silent) {
        toast.error('获取多因素认证状态失败');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMfa(false);
  }, [loadMfa]);

  const handleStartTotpSetup = async () => {
    setSettingUpTotp(true);
    try {
      const res = await setupTotp();
      if (res.isErr) {
        toast.error(res.response.msg || '初始化 TOTP 失败');
        return;
      }
      const { secret, otpauth_url } = res.response.data;
      const qrDataUrl = await QRCode.toDataURL(otpauth_url, {
        width: 200,
        margin: 1,
      });
      setSetupState({ secret, qrDataUrl });
      setSetupCode('');
      setSetupError('');
      setSetupOpen(true);
    } catch {
      toast.error('生成二维码失败，请稍后重试');
    } finally {
      setSettingUpTotp(false);
    }
  };

  const submitConfirmTotp = async (code: string) => {
    if (confirmingTotp) return;
    const cleaned = code.trim();
    if (!/^\d{6}$/.test(cleaned)) {
      setSetupError('请输入 6 位数字验证码');
      return;
    }

    setConfirmingTotp(true);
    setSetupError('');
    try {
      const res = await confirmTotp(cleaned);
      if (res.isErr) {
        setSetupError(res.response.msg || '验证码错误，请重试');
        return;
      }
      setSetupOpen(false);
      setSetupCode('');
      openRecoveryDialogAfterClose(res.response.data.recovery_codes);
      toast.success('已开启两步验证 (TOTP)');
      await loadMfa(true);
    } catch {
      setSetupError('验证失败，请稍后重试');
    } finally {
      setConfirmingTotp(false);
    }
  };

  const handleConfirmTotp = async (e: FormEvent) => {
    e.preventDefault();
    await submitConfirmTotp(setupCode);
  };

  const openVerifyDialog = (mode: TotpVerifyMode) => {
    setVerifyMode(mode);
    setVerifyCode('');
    setVerifyError('');
    setVerifyOpen(true);
  };

  const submitVerifyAction = async (code: string) => {
    if (verifying) return;
    const cleaned = code.trim();
    if (!/^\d{6}$/.test(cleaned)) {
      setVerifyError('请输入 6 位数字验证码');
      return;
    }

    setVerifying(true);
    setVerifyError('');
    try {
      if (verifyMode === 'regenerate') {
        const res = await regenerateRecoveryCodes(cleaned);
        if (res.isErr) {
          setVerifyError(res.response.msg || '验证码错误，请重试');
          return;
        }
        setVerifyOpen(false);
        openRecoveryDialogAfterClose(res.response.data.recovery_codes);
        toast.success('一次性恢复码已重置');
        await loadMfa(true);
      } else {
        const res = await disableTotp(cleaned);
        if (res.isErr) {
          setVerifyError(res.response.msg || '验证码错误，请重试');
          return;
        }
        setVerifyOpen(false);
        toast.success('已关闭两步验证 (TOTP)');
        await loadMfa(true);
      }
    } catch {
      setVerifyError('操作失败，请稍后重试');
    } finally {
      setVerifying(false);
    }
  };

  const handleVerifyAction = async (e: FormEvent) => {
    e.preventDefault();
    await submitVerifyAction(verifyCode);
  };

  const handleCopyAllRecoveryCodes = async () => {
    try {
      await navigator.clipboard.writeText(recoveryCodes.join('\n'));
      setCopiedAll(true);
      toast.success('已复制全部恢复码');
      window.setTimeout(() => setCopiedAll(false), 1600);
    } catch {
      toast.error('复制失败，请手动选中复制');
    }
  };

  const openAddPasskeyDialog = () => {
    setPasskeyName('My Passkey');
    setAddPasskeyOpen(true);
  };

  const handleAddPasskey = async (e: FormEvent) => {
    e.preventDefault();
    if (addingPasskey) return;

    setAddingPasskey(true);
    try {
      const beginRes = await beginPasskeyRegister();
      if (beginRes.isErr) {
        toast.error(beginRes.response.msg || '发起 Passkey 注册失败');
        return;
      }

      const { challenge_token, options } = beginRes.response.data;
      const credential = await createPasskeyCredential(options);

      const finishRes = await finishPasskeyRegister(
        challenge_token,
        passkeyName.trim() || 'Passkey',
        credential
      );
      if (finishRes.isErr) {
        toast.error(finishRes.response.msg || '完成 Passkey 注册失败');
        return;
      }

      toast.success('Passkey 添加成功');
      setAddPasskeyOpen(false);
      setPasskeyName('My Passkey');
      await loadMfa(true);
    } catch (error) {
      if (error instanceof DOMException && error.name === 'NotAllowedError') {
        toast.error('已取消或未完成 Passkey 验证');
      } else {
        toast.error(
          error instanceof Error ? error.message : '添加 Passkey 失败'
        );
      }
    } finally {
      setAddingPasskey(false);
    }
  };

  const handleDeletePasskey = async (id: number) => {
    setDeletingId(id);
    try {
      const res = await deletePasskey(id);
      if (res.isErr) {
        toast.error(res.response.msg || '删除 Passkey 失败');
        return;
      }
      toast.success('Passkey 已删除');
      setConfirmDeleteId(null);
      await loadMfa(true);
    } catch {
      toast.error('删除 Passkey 失败，请稍后重试');
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl space-y-6">
        <div className="rounded-xl border border-border bg-card p-6 shadow-xs">
          <div className="flex items-center justify-between">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
          <Skeleton className="mt-3 h-4 w-3/4" />
          <Skeleton className="mt-5 h-9 w-28 rounded-lg" />
        </div>
        <div className="rounded-xl border border-border bg-card p-6 shadow-xs">
          <div className="flex items-center justify-between">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-9 w-28 rounded-lg" />
          </div>
          <div className="mt-5 space-y-3">
            <Skeleton className="h-14 w-full rounded-lg" />
            <Skeleton className="h-14 w-full rounded-lg" />
          </div>
        </div>
      </div>
    );
  }

  const totpEnabled = Boolean(mfa?.totp_enabled);
  const recoveryRemaining = mfa?.recovery_codes_remaining ?? 0;
  const passkeys = mfa?.passkeys ?? [];

  return (
    <BlurFade className="max-w-3xl space-y-6">
      {/* Section 1: TOTP Authenticator */}
      <section className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
        <div className="flex flex-col gap-4 p-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 items-start gap-3.5">
            <span
              className={
                totpEnabled
                  ? 'mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-success-soft text-success'
                  : 'mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted text-foreground'
              }
            >
              <ShieldCheck className="h-5 w-5" strokeWidth={1.85} />
            </span>

            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-semibold tracking-tight text-foreground">
                  身份验证器 (TOTP)
                </h2>
                <Badge variant={totpEnabled ? 'success' : 'warning'}>
                  {totpEnabled ? '已开启' : '未开启'}
                </Badge>
              </div>

              {totpEnabled ? (
                <p className="text-sm text-muted-foreground">
                  登录时需要提供验证器生成的 6 位动态验证码。当前剩余{' '}
                  <span className="font-medium tabular-nums text-foreground">
                    {recoveryRemaining}
                  </span>{' '}
                  个一次性恢复码。
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">
                  使用 Google Authenticator、1Password 或 Authy
                  等验证器应用生成动态验证码，为你的账户增加第二道安全防线。
                </p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2 sm:pt-0.5">
            {totpEnabled ? (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => openVerifyDialog('regenerate')}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>重置恢复码</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => openVerifyDialog('disable')}
                  className="border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
                >
                  <ShieldOff className="h-3.5 w-3.5" />
                  <span>关闭 TOTP</span>
                </Button>
              </>
            ) : (
              <Button
                type="button"
                size="sm"
                loading={settingUpTotp}
                onClick={() => {
                  void handleStartTotpSetup();
                }}
              >
                <ShieldCheck className="h-4 w-4" />
                <span>开启 TOTP</span>
              </Button>
            )}
          </div>
        </div>
      </section>

      {/* Section 2: Passkey */}
      <section className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
        <div className="flex flex-col gap-4 border-b border-border p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-start gap-3.5">
            <span
              className={
                passkeys.length > 0
                  ? 'mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-success-soft text-success'
                  : 'mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted text-foreground'
              }
            >
              <Fingerprint className="h-5 w-5" strokeWidth={1.85} />
            </span>
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-semibold tracking-tight text-foreground">
                  Passkey（通行密钥）
                </h2>
                {passkeys.length > 0 && (
                  <Badge variant="success" className="tabular-nums">
                    已绑定 {passkeys.length} 个
                  </Badge>
                )}
              </div>
              <p className="text-sm text-muted-foreground">
                使用 Touch ID、面容识别或硬件安全密钥实现防钓鱼的无密码登录与二次验证。
              </p>
            </div>
          </div>

          <div className="shrink-0 self-start sm:self-center">
            {webAuthnSupported ? (
              <Button
                type="button"
                variant={passkeys.length > 0 ? 'outline' : 'default'}
                size="sm"
                onClick={openAddPasskeyDialog}
              >
                <Plus className="h-4 w-4" />
                <span>添加 Passkey</span>
              </Button>
            ) : (
              <Badge variant="warning">当前浏览器不支持</Badge>
            )}
          </div>
        </div>

        {passkeys.length === 0 ? (
          <div className="relative flex flex-col items-center justify-center overflow-hidden px-6 pt-4 pb-10 text-center">
            <div className="relative flex h-44 w-full max-w-xs items-center justify-center">
              <Ripple
                mainCircleSize={64}
                mainCircleOpacity={0.22}
                numCircles={4}
              />
              <div className="relative z-10 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-card text-foreground shadow-xs">
                <Fingerprint className="h-5 w-5" strokeWidth={1.85} />
              </div>
            </div>
            <p className="relative z-10 -mt-2 text-sm font-semibold text-foreground">
              尚未添加任何 Passkey
            </p>
            <p className="relative z-10 mt-1.5 max-w-md text-xs leading-relaxed text-muted-foreground">
              Passkey 基于公钥加密标准，密钥仅保存在你的设备或密码管理器中，不仅能一键快速登录，还能有效抵御钓鱼网站攻击。
            </p>
            {webAuthnSupported && (
              <div className="relative z-10 mt-5">
                <Button
                  type="button"
                  size="sm"
                  onClick={openAddPasskeyDialog}
                >
                  <Fingerprint className="h-4 w-4" />
                  <span>立即添加 Passkey</span>
                </Button>
              </div>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {passkeys.map((pk) => {
              const isConfirming = confirmDeleteId === pk.id;
              const isDeleting = deletingId === pk.id;
              return (
                <li
                  key={pk.id}
                  className="flex flex-col gap-3 px-6 py-4 transition-colors hover:bg-muted/35 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted text-foreground">
                      <Fingerprint className="h-4 w-4" strokeWidth={1.85} />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">
                        {pk.name}
                      </p>
                      <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                        创建于 {dayjs(pk.created_at).format('YYYY-MM-DD HH:mm')}
                        {pk.last_used_at
                          ? ` · 最近使用 ${dayjs(pk.last_used_at).format('YYYY-MM-DD HH:mm')}`
                          : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
                    {isConfirming ? (
                      <>
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          loading={isDeleting}
                          onClick={() => {
                            void handleDeletePasskey(pk.id);
                          }}
                        >
                          确认删除
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={isDeleting}
                          onClick={() => setConfirmDeleteId(null)}
                        >
                          取消
                        </Button>
                      </>
                    ) : (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setConfirmDeleteId(pk.id)}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>删除</span>
                      </Button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Dialog 1: TOTP Setup */}
      <Dialog
        open={setupOpen}
        onOpenChange={(open) => {
          if (!confirmingTotp) {
            setSetupOpen(open);
          }
        }}
      >
        <DialogContent className="sm:max-w-md" preventOutsideClose>
          <DialogHeader>
            <DialogTitle>开启身份验证器 (TOTP)</DialogTitle>
            <DialogDescription>
              使用验证器应用扫描下方二维码，或手动输入密钥后填写 6 位动态验证码完成绑定。
            </DialogDescription>
          </DialogHeader>

          {setupState && (
            <form onSubmit={handleConfirmTotp} className="mt-4 space-y-5">
              <div className="flex flex-col items-center gap-3.5 rounded-xl border border-border bg-muted/40 p-4">
                <div className="rounded-xl border border-border/80 bg-white p-3 shadow-xs">
                  <img
                    src={setupState.qrDataUrl}
                    alt="TOTP 二维码"
                    width={192}
                    height={192}
                    className="block h-[192px] w-[192px]"
                  />
                </div>
                <div className="flex w-full items-center justify-between gap-2 rounded-lg border border-border bg-card px-3 py-2 shadow-xs">
                  <div className="min-w-0">
                    <p className="text-[11px] text-muted-foreground">
                      手动配置密钥
                    </p>
                    <p className="truncate font-mono text-xs font-medium tracking-wider text-foreground select-all">
                      {setupState.secret}
                    </p>
                  </div>
                  <CopyButton value={setupState.secret} size="icon" />
                </div>
              </div>

              <div className="space-y-2 text-center">
                <Label required className="justify-center">
                  6 位动态验证码
                </Label>
                <div className="flex justify-center">
                  <OtpInput
                    value={setupCode}
                    onChange={(val) => {
                      setSetupCode(val);
                      if (setupError) setSetupError('');
                    }}
                    disabled={confirmingTotp}
                    autoFocus
                    onComplete={(val) => {
                      void submitConfirmTotp(val);
                    }}
                  />
                </div>
                <FieldError
                  message={setupError}
                  className="justify-center text-center"
                />
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="ghost"
                  disabled={confirmingTotp}
                  onClick={() => setSetupOpen(false)}
                >
                  取消
                </Button>
                <Button type="submit" loading={confirmingTotp}>
                  验证并开启
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Dialog 2: TOTP Verify (Regenerate / Disable) */}
      <Dialog
        open={verifyOpen}
        onOpenChange={(open) => {
          if (!verifying) {
            setVerifyOpen(open);
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {verifyMode === 'regenerate'
                ? '重置一次性恢复码'
                : '关闭两步验证 (TOTP)'}
            </DialogTitle>
            <DialogDescription>
              {verifyMode === 'regenerate'
                ? '重置后旧的恢复码将立即失效，请输入验证器当前的 6 位动态验证码以继续。'
                : '关闭后登录将不再需要动态验证码，请输入验证器当前的 6 位动态验证码确认关闭。'}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleVerifyAction} className="mt-4 space-y-5">
            <div className="space-y-2 text-center">
              <Label required className="justify-center">
                6 位动态验证码
              </Label>
              <div className="flex justify-center">
                <OtpInput
                  value={verifyCode}
                  onChange={(val) => {
                    setVerifyCode(val);
                    if (verifyError) setVerifyError('');
                  }}
                  disabled={verifying}
                  autoFocus
                  onComplete={
                    verifyMode === 'regenerate'
                      ? (val) => {
                          void submitVerifyAction(val);
                        }
                      : undefined
                  }
                />
              </div>
              <p className="text-xs text-muted-foreground">
                输入身份验证器当前显示的 6 位数字验证码（支持直接粘贴）
              </p>
              <FieldError
                message={verifyError}
                className="justify-center text-center"
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                disabled={verifying}
                onClick={() => setVerifyOpen(false)}
              >
                取消
              </Button>
              <Button
                type="submit"
                variant={verifyMode === 'disable' ? 'destructive' : 'default'}
                loading={verifying}
              >
                {verifyMode === 'regenerate' ? '确认重置' : '确认关闭'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog 3: One-Time Recovery Codes */}
      <Dialog open={recoveryOpen} onOpenChange={setRecoveryOpen}>
        <DialogContent className="sm:max-w-md" preventOutsideClose>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-warning" />
              <span>妥善保存一次性恢复码</span>
            </DialogTitle>
            <DialogDescription>
              当你无法访问验证器设备时，可使用以下恢复码登录。每个恢复码仅可使用一次，关闭后将无法再次查看。
            </DialogDescription>
          </DialogHeader>

          <div className="mt-4 rounded-xl border border-border bg-muted/40 p-4">
            <div className="grid grid-cols-2 gap-2.5">
              {recoveryCodes.map((code) => (
                <div
                  key={code}
                  className="rounded-lg border border-border bg-card px-3 py-2 text-center font-mono text-sm font-medium tracking-wider tabular-nums text-foreground shadow-xs select-all"
                >
                  {code}
                </div>
              ))}
            </div>
          </div>

          <DialogFooter className="sm:justify-between">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                void handleCopyAllRecoveryCodes();
              }}
            >
              {copiedAll ? (
                <Check className="h-4 w-4 text-success" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              <span>{copiedAll ? '已复制全部' : '复制全部'}</span>
            </Button>
            <Button type="button" onClick={() => setRecoveryOpen(false)}>
              我已妥善保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog 4: Add Passkey */}
      <Dialog
        open={addPasskeyOpen}
        onOpenChange={(open) => {
          if (!addingPasskey) {
            setAddPasskeyOpen(open);
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>添加 Passkey</DialogTitle>
            <DialogDescription>
              为当前设备命名，随后浏览器将引导你完成生物识别或安全密钥验证。
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAddPasskey} className="mt-4 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="passkey-name">Passkey 名称</Label>
              <Input
                id="passkey-name"
                value={passkeyName}
                maxLength={64}
                placeholder="例如 MacBook Touch ID"
                disabled={addingPasskey}
                onChange={(e) => setPasskeyName(e.target.value)}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                disabled={addingPasskey}
                onClick={() => setAddPasskeyOpen(false)}
              >
                取消
              </Button>
              <Button type="submit" loading={addingPasskey}>
                开始注册
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </BlurFade>
  );
}
