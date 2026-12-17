import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Blocks,
  CheckCircle2,
  ChevronRight,
  Fingerprint,
  KeyRound,
  ShieldCheck,
  UserCog,
} from 'lucide-react';
import { getAppList, getUserMFA, type UserMFAStatus } from '$api/request';
import type { AppListItem } from '$typings/app';
import { useAuth } from '@/context/auth-context';
import { BlurFade } from '@/components/magicui/blur-fade';
import { MagicCard } from '@/components/magicui/magic-card';
import { NumberTicker } from '@/components/magicui/number-ticker';
import { UserAvatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CopyButton } from '@/components/ui/copy-button';
import { Skeleton } from '@/components/ui/skeleton';

export function OverviewPage() {
  const { user } = useAuth();
  const [mfa, setMfa] = useState<UserMFAStatus | null>(null);
  const [apps, setApps] = useState<AppListItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const loadDashboard = async () => {
      setLoading(true);
      try {
        const [mfaRes, appsRes] = await Promise.all([
          getUserMFA(),
          getAppList(),
        ]);
        if (!active) return;
        if (!mfaRes.isErr) {
          setMfa(mfaRes.response.data);
        }
        if (!appsRes.isErr) {
          setApps(appsRes.response.data.applications ?? []);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  const totpEnabled = Boolean(mfa?.totp_enabled);
  const recoveryRemaining = mfa?.recovery_codes_remaining ?? 0;
  const passkeyCount = mfa?.passkeys.length ?? 0;
  const securityScore = 1 + (totpEnabled ? 1 : 0) + (passkeyCount > 0 ? 1 : 0);
  const topApps = apps.slice(0, 4);

  return (
    <div className="space-y-6">
      {/* Welcome header */}
      <BlurFade delay={0}>
        <section className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex min-w-0 items-center gap-4">
            <UserAvatar
              src={user?.face_url}
              name={user?.nickname || user?.username}
              size="lg"
            />
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <h1 className="truncate text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                  你好，{user?.nickname || user?.username || '用户'}
                </h1>
                {user?.username && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-border bg-muted/60 pl-2 pr-1 py-0.5 font-mono text-xs text-muted-foreground">
                    @{user.username}
                    <CopyButton
                      value={user.username}
                      size="icon"
                      className="h-5 w-5 border-0 bg-transparent hover:bg-background"
                    />
                  </span>
                )}
              </div>
              <p className="line-clamp-2 text-sm text-muted-foreground">
                {user?.self_info?.trim()
                  ? user.self_info
                  : '在 PrimeSSO 统一管理你的个人资料、登录安全与 OIDC 应用。'}
              </p>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            asChild
            className="shrink-0 self-start sm:self-center"
          >
            <Link to="/account/profile">
              <UserCog className="h-4 w-4" />
              <span>个人资料</span>
            </Link>
          </Button>
        </section>
      </BlurFade>

      {/* 3 MagicCard summary cards */}
      <BlurFade delay={0.05}>
        <section
          aria-label="核心状态概览"
          className="grid grid-cols-1 gap-4 sm:grid-cols-3"
        >
          {/* Card 1: TOTP */}
          <MagicCard className="p-5">
            {loading ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-5 w-14 rounded-full" />
                </div>
                <Skeleton className="h-8 w-20" />
                <Skeleton className="h-4 w-32" />
              </div>
            ) : (
              <div className="flex h-full flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
                      <ShieldCheck className="h-4 w-4 text-primary" />
                      两步验证 (TOTP)
                    </span>
                    <Badge variant={totpEnabled ? 'success' : 'warning'}>
                      {totpEnabled ? '已开启' : '未开启'}
                    </Badge>
                  </div>

                  {totpEnabled ? (
                    <div className="space-y-1">
                      <div className="flex items-baseline gap-1.5">
                        <NumberTicker
                          value={recoveryRemaining}
                          className="text-3xl font-semibold tracking-tight text-foreground"
                        />
                        <span className="text-xs text-muted-foreground">
                          个剩余恢复码
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        已启用 6 位动态验证码登录保护
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <p className="text-3xl font-semibold tracking-tight text-foreground">
                        未保护
                      </p>
                      <p className="text-xs text-muted-foreground">
                        绑定验证器 App 防止密码泄露风险
                      </p>
                    </div>
                  )}
                </div>

                <Link
                  to="/account/mfa"
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary transition-colors hover:text-primary-hover"
                >
                  <span>{totpEnabled ? '管理验证器' : '立即开启'}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}
          </MagicCard>

          {/* Card 2: Passkey */}
          <MagicCard className="p-5">
            {loading ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-5 w-14 rounded-full" />
                </div>
                <Skeleton className="h-8 w-20" />
                <Skeleton className="h-4 w-32" />
              </div>
            ) : (
              <div className="flex h-full flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
                      <Fingerprint className="h-4 w-4 text-primary" />
                      通行密钥 (Passkey)
                    </span>
                    <Badge variant={passkeyCount > 0 ? 'success' : 'secondary'}>
                      {passkeyCount > 0 ? '已绑定' : '未绑定'}
                    </Badge>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-baseline gap-1.5">
                      <NumberTicker
                        value={passkeyCount}
                        className="text-3xl font-semibold tracking-tight text-foreground"
                      />
                      <span className="text-xs text-muted-foreground">
                        个设备密钥
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {passkeyCount > 0
                        ? '可使用生物识别或硬件密钥快速登录'
                        : '支持无密码安全登录与二次验证'}
                    </p>
                  </div>
                </div>

                <Link
                  to="/account/mfa"
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary transition-colors hover:text-primary-hover"
                >
                  <span>{passkeyCount > 0 ? '管理通行密钥' : '添加通行密钥'}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}
          </MagicCard>

          {/* Card 3: Developer Apps */}
          <MagicCard className="p-5">
            {loading ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-5 w-12 rounded-full" />
                </div>
                <Skeleton className="h-8 w-20" />
                <Skeleton className="h-4 w-32" />
              </div>
            ) : (
              <div className="flex h-full flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
                      <Blocks className="h-4 w-4 text-primary" />
                      开发者应用
                    </span>
                    <Badge variant="outline">OIDC</Badge>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-baseline gap-1.5">
                      <NumberTicker
                        value={apps.length}
                        className="text-3xl font-semibold tracking-tight text-foreground"
                      />
                      <span className="text-xs text-muted-foreground">
                        个接入应用
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {apps.length > 0
                        ? '管理回调地址、客户端密钥与基础信息'
                        : '接入 PrimeSSO 统一身份认证'}
                    </p>
                  </div>
                </div>

                <Link
                  to="/developer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary transition-colors hover:text-primary-hover"
                >
                  <span>前往开发者中心</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}
          </MagicCard>
        </section>
      </BlurFade>

      {/* Two-column lower section */}
      <BlurFade delay={0.1}>
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          {/* Left: Security health checklist */}
          <div className="rounded-xl border border-border bg-card lg:col-span-3">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <div>
                <h2 className="text-base font-semibold text-foreground">
                  安全健康度清单
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  完成关键安全配置，提升账户防护等级
                </p>
              </div>
              {loading ? (
                <Skeleton className="h-5 w-16 rounded-full" />
              ) : (
                <Badge
                  variant={securityScore === 3 ? 'success' : 'secondary'}
                  className="tabular-nums"
                >
                  {securityScore} / 3 已完成
                </Badge>
              )}
            </div>

            {loading ? (
              <div className="divide-y divide-border p-5">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
                  >
                    <div className="flex items-center gap-3">
                      <Skeleton className="h-8 w-8 rounded-lg" />
                      <div className="space-y-1.5">
                        <Skeleton className="h-4 w-28" />
                        <Skeleton className="h-3.5 w-48" />
                      </div>
                    </div>
                    <Skeleton className="h-8 w-16 rounded-lg" />
                  </div>
                ))}
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {/* Item 1: Password */}
                <li className="flex items-center justify-between gap-4 px-5 py-4">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-success-soft text-success">
                      <CheckCircle2 className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-foreground">
                          登录密码
                        </p>
                        <Badge variant="success">已设置</Badge>
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        建议定期更新密码，避免与其他服务使用相同凭据
                      </p>
                    </div>
                  </div>
                  <Button variant="outline" size="sm" asChild className="shrink-0">
                    <Link to="/account/password">
                      <KeyRound className="h-3.5 w-3.5" />
                      <span>修改密码</span>
                    </Link>
                  </Button>
                </li>

                {/* Item 2: TOTP */}
                <li className="flex items-center justify-between gap-4 px-5 py-4">
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      className={
                        totpEnabled
                          ? 'mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-success-soft text-success'
                          : 'mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-warning-soft text-warning'
                      }
                    >
                      {totpEnabled ? (
                        <CheckCircle2 className="h-4 w-4" />
                      ) : (
                        <AlertCircle className="h-4 w-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-foreground">
                          两步验证 (TOTP)
                        </p>
                        <Badge variant={totpEnabled ? 'success' : 'warning'}>
                          {totpEnabled ? '已开启' : '建议开启'}
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {totpEnabled
                          ? `当前剩余 ${recoveryRemaining} 个一次性恢复码`
                          : '开启后登录需验证 6 位动态码，显著提升账户安全性'}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant={totpEnabled ? 'outline' : 'default'}
                    size="sm"
                    asChild
                    className="shrink-0"
                  >
                    <Link to="/account/mfa">
                      {totpEnabled ? '管理' : '去开启'}
                    </Link>
                  </Button>
                </li>

                {/* Item 3: Passkey */}
                <li className="flex items-center justify-between gap-4 px-5 py-4">
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      className={
                        passkeyCount > 0
                          ? 'mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-success-soft text-success'
                          : 'mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground'
                      }
                    >
                      {passkeyCount > 0 ? (
                        <CheckCircle2 className="h-4 w-4" />
                      ) : (
                        <Fingerprint className="h-4 w-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-foreground">
                          通行密钥 (Passkey)
                        </p>
                        <Badge
                          variant={passkeyCount > 0 ? 'success' : 'secondary'}
                        >
                          {passkeyCount > 0
                            ? `已绑定 ${passkeyCount} 个`
                            : '推荐绑定'}
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        使用 Touch ID、面容或安全密钥实现防钓鱼快速登录
                      </p>
                    </div>
                  </div>
                  <Button variant="outline" size="sm" asChild className="shrink-0">
                    <Link to="/account/mfa">
                      {passkeyCount > 0 ? '管理' : '去绑定'}
                    </Link>
                  </Button>
                </li>
              </ul>
            )}
          </div>

          {/* Right: My applications quick access */}
          <div className="flex flex-col rounded-xl border border-border bg-card lg:col-span-2">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <div>
                <h2 className="text-base font-semibold text-foreground">
                  我的应用快捷入口
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  快速进入已接入的 OIDC 应用配置
                </p>
              </div>
              <Link
                to="/developer"
                className="text-xs font-medium text-primary transition-colors hover:text-primary-hover"
              >
                全部
              </Link>
            </div>

            {loading ? (
              <div className="space-y-3 p-5">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="flex items-center gap-3">
                    <Skeleton className="h-9 w-9 rounded-lg" />
                    <div className="flex-1 space-y-1.5">
                      <Skeleton className="h-4 w-28" />
                      <Skeleton className="h-3 w-36" />
                    </div>
                  </div>
                ))}
              </div>
            ) : topApps.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-5 py-10 text-center">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-muted/60 text-muted-foreground">
                  <Blocks className="h-5 w-5" />
                </div>
                <p className="mt-3 text-sm font-medium text-foreground">
                  暂无开发者应用
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  创建一个 OIDC 客户端应用，接入 PrimeSSO 登录认证
                </p>
                <Button variant="outline" size="sm" asChild className="mt-4">
                  <Link to="/developer">前往开发者中心</Link>
                </Button>
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {topApps.map((app) => (
                  <li key={app.id}>
                    <Link
                      to={`/developer/apps/${app.id}/general`}
                      className="group flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-muted/50"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <UserAvatar
                          src={app.icon_url}
                          name={app.name}
                          size="sm"
                          className="rounded-lg"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-foreground group-hover:text-primary">
                            {app.name}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {app.description || app.id}
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/60 transition-transform duration-150 ease-[var(--ease-out)] group-hover:translate-x-0.5 group-hover:text-foreground" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </BlurFade>
    </div>
  );
}
