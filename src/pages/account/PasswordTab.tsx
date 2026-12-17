import { useState, type FormEvent } from 'react';
import { KeyRound } from 'lucide-react';
import { toast } from 'sonner';
import { patchUserPassword } from '$api/request';
import { encryptPasswordPair } from '$utils/crypto';
import { BlurFade } from '@/components/magicui/blur-fade';
import { Button } from '@/components/ui/button';
import { FieldError, Label, PasswordInput } from '@/components/ui/input';

interface TouchedState {
  oldPassword: boolean;
  newPassword: boolean;
  confirmNewPassword: boolean;
}

const INITIAL_TOUCHED: TouchedState = {
  oldPassword: false,
  newPassword: false,
  confirmNewPassword: false,
};

export function PasswordTab() {
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [touched, setTouched] = useState<TouchedState>(INITIAL_TOUCHED);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const oldPasswordError = !oldPassword ? '请输入当前密码' : '';
  const newPasswordError = !newPassword
    ? '请输入新密码'
    : oldPassword && newPassword === oldPassword
      ? '新密码不能与当前密码相同'
      : '';
  const confirmNewPasswordError = !confirmNewPassword
    ? '请再次输入新密码'
    : newPassword !== confirmNewPassword
      ? '两次输入的新密码不一致'
      : '';

  const showOldError = (touched.oldPassword || submitted) && oldPasswordError;
  const showNewError = (touched.newPassword || submitted) && newPasswordError;
  const showConfirmError =
    (touched.confirmNewPassword || submitted) && confirmNewPasswordError;

  const isValid =
    !oldPasswordError && !newPasswordError && !confirmNewPasswordError;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (!isValid || submitting) return;

    setSubmitting(true);
    try {
      const { oldEncrypted, newEncrypted, rsaToken } =
        await encryptPasswordPair(oldPassword, newPassword);

      const res = await patchUserPassword({
        old_password: oldEncrypted,
        new_password: newEncrypted,
        rsa_token: rsaToken,
      });

      if (res.isErr) {
        toast.error(res.response.msg || '密码修改失败');
        return;
      }

      toast.success('密码修改成功');
      setOldPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setTouched(INITIAL_TOUCHED);
      setSubmitted(false);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : '密码修改失败，请稍后重试'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <BlurFade>
      <div className="max-w-2xl overflow-hidden rounded-xl border border-border bg-card">
        <div className="flex items-start gap-3 border-b border-border p-6">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/60 text-primary">
            <KeyRound className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-foreground">
              修改登录密码
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              建议使用包含字母、数字和符号的独立强密码，保护你的账户安全。
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="old-password" required>
              当前密码
            </Label>
            <PasswordInput
              id="old-password"
              value={oldPassword}
              autoComplete="current-password"
              placeholder="输入当前使用的密码"
              disabled={submitting}
              error={Boolean(showOldError)}
              onChange={(e) => setOldPassword(e.target.value)}
              onBlur={() =>
                setTouched((prev) => ({ ...prev, oldPassword: true }))
              }
            />
            <FieldError message={showOldError || undefined} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="new-password" required>
              新密码
            </Label>
            <PasswordInput
              id="new-password"
              value={newPassword}
              autoComplete="new-password"
              placeholder="输入新的登录密码"
              disabled={submitting}
              error={Boolean(showNewError)}
              onChange={(e) => setNewPassword(e.target.value)}
              onBlur={() =>
                setTouched((prev) => ({ ...prev, newPassword: true }))
              }
            />
            <FieldError message={showNewError || undefined} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="confirm-new-password" required>
              确认新密码
            </Label>
            <PasswordInput
              id="confirm-new-password"
              value={confirmNewPassword}
              autoComplete="new-password"
              placeholder="再次输入新的登录密码"
              disabled={submitting}
              error={Boolean(showConfirmError)}
              onChange={(e) => setConfirmNewPassword(e.target.value)}
              onBlur={() =>
                setTouched((prev) => ({ ...prev, confirmNewPassword: true }))
              }
            />
            <FieldError message={showConfirmError || undefined} />
          </div>

          <div className="flex items-center justify-end border-t border-border pt-5">
            <Button type="submit" loading={submitting}>
              更新密码
            </Button>
          </div>
        </form>
      </div>
    </BlurFade>
  );
}
