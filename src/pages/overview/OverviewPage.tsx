import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import {
  Activity,
  AlertCircle,
  AppWindow,
  ArrowUpRight,
  Blocks,
  CheckCircle2,
  ChevronRight,
  KeyRound,
  LogIn,
  ShieldAlert,
  ShieldCheck,
  UserCog,
} from 'lucide-react';
import {
  getAppList,
  getUserActivity,
  getUserApiKeys,
  getUserGrants,
  getUserMFA,
  type ActivityStats,
  type AuditLogItem,
  type UserApiKeyItem,
  type UserGrantItem,
  type UserMFAStatus,
} from '$api/request';
import type { AppListItem } from '$typings/app';
import { useAuth } from '@/context/auth-context';
import { BlurFade } from '@/components/magicui/blur-fade';
import { MagicCard } from '@/components/magicui/magic-card';
import { NumberTicker } from '@/components/magicui/number-ticker';
import { UserAvatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { CopyButton } from '@/components/ui/copy-button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import {
  describeAuditEvent,
  formatAuthMethod,
  formatOidcScope,
  formatTimeRelative,
  parseUserAgentShort,
} from '@/utils/activity';

const RING_RADIUS = 30;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function OverviewPage() {
  const { user } = useAuth();
  const reduceMotion = useReducedMotion();
  const [mfa, setMfa] = useState<UserMFAStatus | null>(null);
  const [apps, setApps] = useState<AppListItem[]>([]);
  const [grants, setGrants] = useState<UserGrantItem[]>([]);
  const [apiKeys, setApiKeys] = useState<UserApiKeyItem[]>([]);
  const [recentLogs, setRecentLogs] = useState<AuditLogItem[]>([]);
  const [activityStats, setActivityStats] = useState<ActivityStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const loadDashboard = async () => {
      setLoading(true);
      try {
        const [mfaRes, appsRes, grantsRes, activityRes, keysRes] =
          await Promise.all([
            getUserMFA(),
            getAppList(),
            getUserGrants(),
            getUserActivity({ page: 1, page_size: 5 }),
            getUserApiKeys(),
          ]);
        if (!active) return;
        if (!mfaRes.isErr) setMfa(mfaRes.response.data);
        if (!appsRes.isErr) setApps(appsRes.response.data.applications ?? []);
        if (!grantsRes.isErr) setGrants(grantsRes.response.data.grants ?? []);
        if (!activityRes.isErr) {
          setRecentLogs(activityRes.response.data.items ?? []);
          setActivityStats(activityRes.response.data.stats ?? null);
        }
        if (!keysRes.isErr) setApiKeys(keysRes.response.data.api_keys ?? []);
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
  const securityPercent = Math.round((securityScore / 3) * 100);
  const strokeDashoffset = RING_CIRCUMFERENCE * (1 - securityScore / 3);
  const isStrongSecurity = securityScore >= 2;
  const activeKeyCount = apiKeys.filter((k) => k.status === 'active').length;

  const topApps = apps.slice(0, 4);
  const topGrants = grants.slice(0, 4);

  return (
    <div className="space-y-6">
      {/* Hero Identity & Security Score Ring */}
      <BlurFade delay={0}>
        <section className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(113,113,122,0.08),transparent_58%)] dark:bg-[radial-gradient(ellipse_at_top_right,rgba(255,255,255,0.06),transparent_58%)]"
          />

          <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-4">
              <UserAvatar
                src={user?.face_url}
                name={user?.nickname || user?.username}
                size="lg"
                className="ring-2 ring-background shadow-xs"
              />
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <h1 className="truncate text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                    你好，{user?.nickname || user?.username || '用户'}
                  </h1>
                  {user?.username && (
                    <span className="inline-flex items-center gap-1 rounded-md border border-border bg-muted/70 py-0.5 pr-1 pl-2 font-mono text-xs text-muted-foreground">
                      @{user.username}
                      <CopyButton
                        value={user.username}
                        size="icon"
                        className="h-5 w-5 border-0 bg-transparent hover:bg-background"
                      />
                    </span>
                  )}
                </div>
                <p className="line-clamp-1 max-w-xl text-sm text-muted-foreground">
                  {activityStats?.last_login_at
                    ? `最近登录 ${formatTimeRelative(activityStats.last_login_at)}${
                        activityStats.last_login_method
                          ? ` · ${formatAuthMethod(activityStats.last_login_method)}`
                          : ''
                      }${activityStats.last_login_ip ? ` · ${activityStats.last_login_ip}` : ''}`
                    : user?.self_info?.trim() ||
                      '统一管理个人身份、多因素安全与 OIDC 应用。'}
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <Button variant="outline" size="sm" asChild>
                    <Link to="/account/profile">
                      <UserCog className="h-3.5 w-3.5" />
                      <span>编辑资料</span>
                    </Link>
                  </Button>
                  <Button variant="ghost" size="sm" asChild>
                    <Link to="/developer/keys">
                      <KeyRound className="h-3.5 w-3.5" />
                      <span>API 密钥</span>
                    </Link>
                  </Button>
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-4 self-start rounded-xl border border-border/70 bg-muted/40 px-4 py-3 sm:self-center">
              {loading ? (
                <>
                  <Skeleton className="h-[72px] w-[72px] rounded-full" />
                  <div className="space-y-1.5">
                    <Skeleton className="h-3.5 w-16" />
                    <Skeleton className="h-5 w-20" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                </>
              ) : (
                <>
                  <div className="relative flex h-[72px] w-[72px] shrink-0 items-center justify-center">
                    <svg
                      viewBox="0 0 72 72"
                      className="h-[72px] w-[72px] -rotate-90"
                      aria-hidden="true"
                    >
                      <circle
                        cx="36"
                        cy="36"
                        r={RING_RADIUS}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="5.5"
                        className="text-border"
                      />
                      <motion.circle
                        cx="36"
                        cy="36"
                        r={RING_RADIUS}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="5.5"
                        strokeLinecap="round"
                        strokeDasharray={RING_CIRCUMFERENCE}
                        initial={{ strokeDashoffset: RING_CIRCUMFERENCE }}
                        animate={{ strokeDashoffset }}
                        transition={{
                          duration: reduceMotion ? 0.01 : 0.75,
                          ease: [0.23, 1, 0.32, 1],
                        }}
                        className={cn(
                          isStrongSecurity
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-amber-500 dark:text-amber-400'
                        )}
                      />
                    </svg>
                    <span className="absolute text-sm font-semibold tabular-nums text-foreground">
                      {securityPercent}%
                    </span>
                  </div>

                  <div className="min-w-0 space-y-1">
                    <p className="text-xs font-medium text-muted-foreground">
                      账户防护
                    </p>
                    <p className="text-base font-semibold tracking-tight tabular-nums text-foreground">
                      {securityScore} / 3 项已就绪
                    </p>
                    <Link
                      to="/account/mfa"
                      className="group/sec inline-flex items-center gap-0.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
                    >
                      <span>{securityScore === 3 ? '查看配置' : '完善防护'}</span>
                      <ArrowUpRight className="h-3 w-3 transition-transform duration-150 ease-[var(--ease-out)] group-hover/sec:translate-x-0.5 group-hover/sec:-translate-y-0.5" />
                    </Link>
                  </div>
                </>
              )}
            </div>
          </div>
        </section>
      </BlurFade>

      {/* 4 Compact KPI Cards */}
      <BlurFade delay={0.04}>
        <section
          aria-label="核心指标"
          className="grid grid-cols-2 gap-4 lg:grid-cols-4"
        >
          {[
            {
              title: '近 30 天登录',
              value: activityStats?.logins_30d ?? 0,
              unit: '次',
              sub:
                activityStats && activityStats.failed_30d > 0
                  ? `${activityStats.failed_30d} 次失败尝试`
                  : '无异常失败记录',
              to: '/account/activity',
              icon: Activity,
            },
            {
              title: '已授权应用',
              value: grants.length,
              unit: '个',
              sub: grants.length > 0 ? '随时可撤销令牌' : '暂无授权记录',
              to: '/account/grants',
              icon: AppWindow,
            },
            {
              title: '开发者应用',
              value: apps.length,
              unit: '个',
              sub: apps.length > 0 ? 'OIDC 客户端配置' : '创建 OIDC 应用',
              to: '/developer',
              icon: Blocks,
            },
            {
              title: 'API 密钥',
              value: activeKeyCount,
              unit: '个生效',
              sub:
                apiKeys.length > activeKeyCount
                  ? `另有 ${apiKeys.length - activeKeyCount} 个已停用`
                  : 'OpenAPI 自动化凭证',
              to: '/developer/keys',
              icon: KeyRound,
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <Link key={card.title} to={card.to} className="group block">
                <MagicCard className="h-full p-4 shadow-xs sm:p-5">
                  {loading ? (
                    <div className="space-y-3">
                      <Skeleton className="h-5 w-24" />
                      <Skeleton className="h-8 w-16" />
                      <Skeleton className="h-3.5 w-28" />
                    </div>
                  ) : (
                    <div className="flex h-full flex-col justify-between gap-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-medium text-muted-foreground">
                          {card.title}
                        </span>
                        <Icon
                          className="h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground"
                          strokeWidth={1.75}
                        />
                      </div>

                      <div className="flex items-baseline gap-1.5">
                        <NumberTicker
                          value={card.value}
                          className="text-2xl font-semibold tracking-tight tabular-nums text-foreground sm:text-3xl"
                        />
                        <span className="text-xs text-muted-foreground">
                          {card.unit}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-1 text-xs text-muted-foreground">
                        <span className="truncate">{card.sub}</span>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-60 transition-transform duration-150 ease-[var(--ease-out)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
                      </div>
                    </div>
                  )}
                </MagicCard>
              </Link>
            );
          })}
        </section>
      </BlurFade>

      {/* Middle 3:2 Bento — Recent Activity & Security Checklist */}
      <BlurFade delay={0.08}>
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          {/* Left: Recent Login & Auth Activity */}
          <div className="flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-xs lg:col-span-3">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <h2 className="text-base font-semibold tracking-tight text-foreground">
                最近登录与安全动态
              </h2>
              <Link
                to="/account/activity"
                className="group/all inline-flex items-center gap-0.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                <span>完整日志</span>
                <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-150 ease-[var(--ease-out)] group-hover/all:translate-x-0.5 group-hover/all:-translate-y-0.5" />
              </Link>
            </div>

            {loading ? (
              <div className="divide-y divide-border px-5">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center justify-between gap-4 py-3.5">
                    <div className="flex items-center gap-3">
                      <Skeleton className="h-8 w-8 rounded-lg" />
                      <div className="space-y-1.5">
                        <Skeleton className="h-3.5 w-32" />
                        <Skeleton className="h-3 w-48" />
                      </div>
                    </div>
                    <Skeleton className="h-3 w-14" />
                  </div>
                ))}
              </div>
            ) : recentLogs.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-5 py-12 text-center">
                <Activity className="h-5 w-5 text-muted-foreground" strokeWidth={1.75} />
                <p className="mt-2.5 text-sm font-medium text-foreground">
                  暂无行为记录
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  登录、应用授权和密钥操作将实时记录在此。
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {recentLogs.map((item) => {
                  const { title, subtitle } = describeAuditEvent(item);
                  const failed = item.status === 'failed';
                  return (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-muted/35"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={cn(
                            'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border',
                            failed
                              ? 'border-destructive/30 bg-destructive/10 text-destructive'
                              : 'border-border/70 bg-muted/50 text-foreground'
                          )}
                        >
                          {failed ? (
                            <ShieldAlert className="h-4 w-4" strokeWidth={1.85} />
                          ) : item.event_type === 'oidc.authorize' ? (
                            <AppWindow className="h-4 w-4" strokeWidth={1.85} />
                          ) : item.event_type === 'login.success' ? (
                            <LogIn className="h-4 w-4" strokeWidth={1.85} />
                          ) : (
                            <ShieldCheck className="h-4 w-4" strokeWidth={1.85} />
                          )}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              aria-hidden="true"
                              className={cn(
                                'h-1.5 w-1.5 shrink-0 rounded-full',
                                failed ? 'bg-destructive' : 'bg-emerald-500'
                              )}
                            />
                            <p className="truncate text-sm font-medium text-foreground">
                              {title}
                            </p>
                          </div>
                          <p className="truncate text-xs text-muted-foreground">
                            {[
                              subtitle,
                              item.ip || null,
                              parseUserAgentShort(item.user_agent),
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                        {formatTimeRelative(item.created_at)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Right: Security Checklist */}
          <div className="flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-xs lg:col-span-2">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <h2 className="text-base font-semibold tracking-tight text-foreground">
                安全配置
              </h2>
              <Link
                to="/account/mfa"
                className="group/all inline-flex items-center gap-0.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                <span>管理</span>
                <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-150 ease-[var(--ease-out)] group-hover/all:translate-x-0.5 group-hover/all:-translate-y-0.5" />
              </Link>
            </div>

            {loading ? (
              <div className="divide-y divide-border px-5">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="flex items-center justify-between gap-3 py-4">
                    <div className="flex items-center gap-3">
                      <Skeleton className="h-8 w-8 rounded-lg" />
                      <div className="space-y-1.5">
                        <Skeleton className="h-3.5 w-24" />
                        <Skeleton className="h-3 w-32" />
                      </div>
                    </div>
                    <Skeleton className="h-7 w-14 rounded-lg" />
                  </div>
                ))}
              </div>
            ) : (
              <ul className="divide-y divide-border">
                <li className="flex items-center justify-between gap-3 px-5 py-4 transition-colors hover:bg-muted/35">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-success-soft text-success">
                      <CheckCircle2 className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground">
                        登录密码
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        已设置主密码
                      </p>
                    </div>
                  </div>
                  <Button variant="outline" size="sm" asChild className="shrink-0">
                    <Link to="/account/password">修改</Link>
                  </Button>
                </li>

                <li className="flex items-center justify-between gap-3 px-5 py-4 transition-colors hover:bg-muted/35">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={
                        totpEnabled
                          ? 'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-success-soft text-success'
                          : 'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-warning-soft text-warning'
                      }
                    >
                      {totpEnabled ? (
                        <CheckCircle2 className="h-4 w-4" />
                      ) : (
                        <AlertCircle className="h-4 w-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground">
                        两步验证 (TOTP)
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {totpEnabled
                          ? `剩余 ${recoveryRemaining} 个恢复码`
                          : '尚未开启'}
                      </p>
                    </div>
                  </div>
                  <Button variant="outline" size="sm" asChild className="shrink-0">
                    <Link to="/account/mfa">
                      {totpEnabled ? '管理' : '开启'}
                    </Link>
                  </Button>
                </li>

                <li className="flex items-center justify-between gap-3 px-5 py-4 transition-colors hover:bg-muted/35">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={
                        passkeyCount > 0
                          ? 'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-success-soft text-success'
                          : 'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-warning-soft text-warning'
                      }
                    >
                      {passkeyCount > 0 ? (
                        <CheckCircle2 className="h-4 w-4" />
                      ) : (
                        <AlertCircle className="h-4 w-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground">
                        通行密钥 (Passkey)
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {passkeyCount > 0
                          ? `已绑定 ${passkeyCount} 台设备`
                          : '尚未绑定'}
                      </p>
                    </div>
                  </div>
                  <Button variant="outline" size="sm" asChild className="shrink-0">
                    <Link to="/account/mfa">
                      {passkeyCount > 0 ? '管理' : '绑定'}
                    </Link>
                  </Button>
                </li>
              </ul>
            )}
          </div>
        </section>
      </BlurFade>

      {/* Bottom 1:1 Bento — Authorized Apps & Developer Apps */}
      <BlurFade delay={0.12}>
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Left: Authorized Applications */}
          <div className="flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-xs">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <h2 className="text-base font-semibold tracking-tight text-foreground">
                已授权应用
              </h2>
              <Link
                to="/account/grants"
                className="group/all inline-flex items-center gap-0.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                <span>管理</span>
                <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-150 ease-[var(--ease-out)] group-hover/all:translate-x-0.5 group-hover/all:-translate-y-0.5" />
              </Link>
            </div>

            {loading ? (
              <div className="space-y-3 p-5">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="flex items-center gap-3">
                    <Skeleton className="h-9 w-9 rounded-lg" />
                    <div className="flex-1 space-y-1.5">
                      <Skeleton className="h-4 w-28" />
                      <Skeleton className="h-3 w-40" />
                    </div>
                  </div>
                ))}
              </div>
            ) : topGrants.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-5 py-10 text-center">
                <AppWindow className="h-5 w-5 text-muted-foreground" strokeWidth={1.75} />
                <p className="mt-2.5 text-sm font-medium text-foreground">
                  暂无已授权应用
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  使用 PrimeSSO 登录第三方或一方应用后将显示在此。
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {topGrants.map((grant) => (
                  <li key={grant.app_id}>
                    <Link
                      to="/account/grants"
                      className="group flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-muted/40"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <UserAvatar
                          src={grant.icon_url ?? undefined}
                          name={grant.app_name}
                          size="sm"
                          className="rounded-lg"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-foreground">
                            {grant.app_name}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {grant.scopes.map(formatOidcScope).join(' · ')}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                        {formatTimeRelative(grant.updated_at)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Right: Developer Apps */}
          <div className="flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-xs">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <h2 className="text-base font-semibold tracking-tight text-foreground">
                我的开发者应用
              </h2>
              <Link
                to="/developer"
                className="group/all inline-flex items-center gap-0.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                <span>全部</span>
                <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-150 ease-[var(--ease-out)] group-hover/all:translate-x-0.5 group-hover/all:-translate-y-0.5" />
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
                <Blocks className="h-5 w-5 text-muted-foreground" strokeWidth={1.75} />
                <p className="mt-2.5 text-sm font-medium text-foreground">
                  暂无开发者应用
                </p>
                <Button variant="outline" size="sm" asChild className="mt-3">
                  <Link to="/developer">前往创建</Link>
                </Button>
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {topApps.map((app) => (
                  <li key={app.id}>
                    <Link
                      to={`/developer/apps/${app.id}/general`}
                      className="group flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-muted/40"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <UserAvatar
                          src={app.icon_url}
                          name={app.name}
                          size="sm"
                          className="rounded-lg"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-foreground">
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
