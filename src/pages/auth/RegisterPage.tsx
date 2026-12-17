import { useCallback, useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';

import { ShimmerButton } from '@/components/magicui/shimmer-button';
import {
  FieldError,
  Input,
  Label,
  PasswordInput,
} from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { submitRegister } from '$api/request';
import { encryptPassword } from '$utils/crypto';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface RegisterFieldErrors {
  username?: string;
  nickname?: string;
  email?: string;
  password?: string;
  checkPassword?: string;
}

export function RegisterPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const [username, setUsername] = useState('');
  const [nickname, setNickname] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [checkPassword, setCheckPassword] = useState('');

  const [errors, setErrors] = useState<RegisterFieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [shake, setShake] = useState(false);

  const triggerShake = useCallback(() => {
    setShake(false);
    requestAnimationFrame(() => setShake(true));
  }, []);

  const clearError = (key: keyof RegisterFieldErrors) => {
    setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));
  };

  const validate = (): RegisterFieldErrors => {
    const next: RegisterFieldErrors = {};
    const u = username.trim();
    const n = nickname.trim();
    const em = email.trim();

    if (!u) {
      next.username = '请输入 ID';
    } else if (u.length > 24) {
      next.username = 'ID 长度需在 1–24 个字符之间';
    }

    if (!n) {
      next.nickname = '请输入用户名';
    } else if (n.length > 24) {
      next.nickname = '用户名长度需在 1–24 个字符之间';
    }

    if (!em) {
      next.email = '请输入邮箱地址';
    } else if (!EMAIL_REGEX.test(em)) {
      next.email = '邮箱格式不正确';
    }

    if (!password) {
      next.password = '请输入密码';
    }

    if (!checkPassword) {
      next.checkPassword = '请再次输入密码';
    } else if (checkPassword !== password) {
      next.checkPassword = '两次输入的密码不一致';
    }

    return next;
  };

  const passwordsMatch =
    password.length > 0 &&
    checkPassword.length > 0 &&
    checkPassword === password;

  const liveMismatchError =
    checkPassword.length > 0 && checkPassword !== password
      ? '两次输入的密码不一致'
      : errors.checkPassword;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const nextErrors = validate();
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      triggerShake();
      return;
    }

    setErrors({});
    setSubmitting(true);

    try {
      const { encrypted, rsaToken } = await encryptPassword(password);
      const res = await submitRegister({
        username: username.trim(),
        nickname: nickname.trim(),
        email: email.trim(),
        password: encrypted,
        rsa_token: rsaToken,
      });

      if (res.isErr) {
        toast.error(`创建失败：${res.response.msg}`);
        triggerShake();
      } else {
        toast.success('账号创建成功，请登录');
        navigate(
          { pathname: '/auth/login', search: location.search },
          { replace: true }
        );
      }
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : '创建账号失败，请重试';
      toast.error(msg);
      triggerShake();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          创建你的账号
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          一个账号即可安全通行所有接入 PrimeSSO 的服务
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
        <div className="space-y-1.5">
          <Label htmlFor="register-username" required>
            ID
          </Label>
          <Input
            id="register-username"
            name="username"
            value={username}
            onChange={(e) => {
              setUsername(e.target.value);
              clearError('username');
            }}
            placeholder="请输入用于登录的 ID"
            autoComplete="username"
            maxLength={24}
            error={Boolean(errors.username)}
            className="h-10"
          />
          <FieldError message={errors.username} />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="register-nickname" required>
            用户名
          </Label>
          <Input
            id="register-nickname"
            name="nickname"
            value={nickname}
            onChange={(e) => {
              setNickname(e.target.value);
              clearError('nickname');
            }}
            placeholder="请输入用户名"
            autoComplete="nickname"
            maxLength={24}
            error={Boolean(errors.nickname)}
            className="h-10"
          />
          <FieldError message={errors.nickname} />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="register-email" required>
            邮箱地址
          </Label>
          <Input
            id="register-email"
            name="email"
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              clearError('email');
            }}
            placeholder="name@example.com"
            autoComplete="email"
            error={Boolean(errors.email)}
            className="h-10"
          />
          <FieldError message={errors.email} />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="register-password" required>
            密码
          </Label>
          <PasswordInput
            id="register-password"
            name="password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              clearError('password');
            }}
            placeholder="请输入密码"
            autoComplete="new-password"
            error={Boolean(errors.password)}
            className="h-10"
          />
          <FieldError message={errors.password} />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="register-check-password" required>
              确认密码
            </Label>
            {passwordsMatch && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2} />
                密码已匹配
              </span>
            )}
          </div>
          <PasswordInput
            id="register-check-password"
            name="checkPassword"
            value={checkPassword}
            onChange={(e) => {
              setCheckPassword(e.target.value);
              clearError('checkPassword');
            }}
            placeholder="请再次输入密码"
            autoComplete="new-password"
            error={Boolean(liveMismatchError)}
            className="h-10"
          />
          <FieldError message={liveMismatchError} />
        </div>

        <ShimmerButton
          type="submit"
          loading={submitting}
          onAnimationEnd={() => setShake(false)}
          className={cn('mt-2 h-10 w-full', shake && 'animate-shake')}
        >
          创建账号
        </ShimmerButton>
      </form>
    </div>
  );
}
