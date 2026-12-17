import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, Check, ExternalLink, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';

import { useAuth } from '@/context/auth-context';
import { AnimatedBeam } from '@/components/magicui/animated-beam';
import { AnimatedGridPattern } from '@/components/magicui/animated-grid-pattern';
import { AnimatedThemeToggler } from '@/components/magicui/animated-theme-toggler';
import { BlurFade } from '@/components/magicui/blur-fade';
import { ShineBorder } from '@/components/magicui/shine-border';
import { ShimmerButton } from '@/components/magicui/shimmer-button';
import { UserAvatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { BrandMark } from '@/components/ui/brand-mark';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  authorizeOidc,
  getOidcClient,
  type OidcClientInfo,
} from '$api/request';
import { saveOidcConsentSearch, SCOPE_DESCRIPTIONS } from '$utils/oidc';

function parseHostname(rawUrl?: string): string | null {
  if (!rawUrl) return null;
  try {
    return new URL(rawUrl).hostname;
  } catch {
    return null;
  }
}

export function OidcConsentPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { user, refreshUser } = useAuth();

  const [app, setApp] = useState<OidcClientInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handshakeRef = useRef<HTMLDivElement>(null);
  const appNodeRef = useRef<HTMLDivElement>(null);
  const ssoNodeRef = useRef<HTMLDivElement>(null);

  const params = useMemo(
    () => ({
      clientId: searchParams.get('client_id') || '',
      scope: searchParams.get('scope') || 'openid',
      state: searchParams.get('state') || '',
      redirectUri: searchParams.get('redirect_uri') || '',
      responseType: searchParams.get('response_type') || 'code',
      nonce: searchParams.get('nonce') || '',
      codeChallenge: searchParams.get('code_challenge') || '',
      codeChallengeMethod: searchParams.get('code_challenge_method') || '',
    }),
    [searchParams]
  );

  const scopes = useMemo(
    () =>
      params.scope
        .split(/\s+/)
        .map((s) => s.trim())
        .filter(Boolean),
    [params.scope]
  );

  useEffect(() => {
    let cancelled = false;

    const init = async () => {
      setLoading(true);
      setErrorMsg('');
      setApp(null);

      const currentUser = await refreshUser({ silent: true });
      if (cancelled) return;

      if (!currentUser) {
        saveOidcConsentSearch(searchParams);
        navigate(
          { pathname: '/auth/login', search: location.search },
          { replace: true }
        );
        return;
      }

      if (!params.clientId || !params.redirectUri) {
        setErrorMsg('缺少必要的 client_id 或 redirect_uri 参数');
        setLoading(false);
        return;
      }

      try {
        const res = await getOidcClient(params.clientId);
        if (cancelled) return;

        if (!res.isErr) {
          setApp(res.response.data);
        } else {
          setErrorMsg(res.response.msg || '无法获取应用信息');
        }
      } catch {
        if (!cancelled) {
          setErrorMsg('网络错误，无法获取应用信息');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void init();

    return () => {
      cancelled = true;
    };
  }, [
    location.search,
    navigate,
    params.clientId,
    params.redirectUri,
    refreshUser,
    searchParams,
  ]);

  const handleConsent = async () => {
    setSubmitting(true);
    try {
      const res = await authorizeOidc({
        client_id: params.clientId,
        scope: params.scope,
        state: params.state,
        redirect_uri: params.redirectUri,
        response_type: params.responseType,
        nonce: params.nonce,
        code_challenge: params.codeChallenge,
        code_challenge_method: params.codeChallengeMethod,
      });

      if (!res.isErr && res.response.data.redirect_to) {
        window.location.href = res.response.data.redirect_to;
        return;
      }
      if (res.isErr) {
        toast.error(`授权失败：${res.response.msg}`);
      } else {
        toast.error('授权响应异常，请重试');
      }
    } catch {
      toast.error('授权请求失败，请重试');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeny = () => {
    if (!params.redirectUri) return;
    try {
      const target = new URL(params.redirectUri);
      target.searchParams.set('error', 'access_denied');
      if (params.state) {
        target.searchParams.set('state', params.state);
      }
      window.location.href = target.toString();
    } catch {
      toast.error('无效的回调地址');
    }
  };

  const homepageHost = parseHostname(app?.homepage_url);
  const redirectHost = parseHostname(params.redirectUri);
  const year = new Date().getFullYear();

  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-clip bg-background text-foreground">
      <AnimatedGridPattern
        numSquares={24}
        maxOpacity={0.09}
        duration={4}
        className="[mask-image:radial-gradient(660px_circle_at_center,white,transparent)]"
      />

      <header className="relative z-10 flex items-center justify-between px-5 py-4 sm:px-8 sm:py-5">
        <BrandMark />
        <AnimatedThemeToggler />
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-6">
        <BlurFade className="w-full max-w-[440px]">
          <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-lg sm:p-7">
            <ShineBorder
              borderWidth={1}
              duration={12}
              shineColor={['#a1a1aa', '#52525b', '#e4e4e7']}
            />

            {loading ? (
              <div className="space-y-6">
                <div className="flex flex-col items-center gap-4">
                  <div className="flex w-full max-w-[240px] items-center justify-between">
                    <Skeleton className="h-14 w-14 rounded-2xl" />
                    <Skeleton className="h-2 w-20 rounded-full" />
                    <Skeleton className="h-14 w-14 rounded-2xl" />
                  </div>
                  <div className="flex flex-col items-center gap-2">
                    <Skeleton className="h-5 w-40" />
                    <Skeleton className="h-4 w-56" />
                  </div>
                </div>

                <div className="space-y-2.5 rounded-xl border border-border bg-muted/35 p-4">
                  <Skeleton className="h-3.5 w-28" />
                  <Skeleton className="h-10 w-full rounded-lg" />
                  <Skeleton className="h-10 w-full rounded-lg" />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Skeleton className="h-10 w-full rounded-lg" />
                  <Skeleton className="h-10 w-full rounded-lg" />
                </div>
              </div>
            ) : errorMsg ? (
              <div className="flex flex-col items-center py-4 text-center">
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-destructive/20 bg-destructive/10 text-destructive">
                  <AlertCircle className="h-6 w-6" strokeWidth={1.75} />
                </div>
                <h1 className="text-lg font-semibold tracking-tight text-foreground">
                  授权请求无效
                </h1>
                <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted-foreground">
                  {errorMsg}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate('/', { replace: true })}
                  className="mt-6"
                >
                  返回总览
                </Button>
              </div>
            ) : app ? (
              <div>
                {/* Signature Handshake Visual */}
                <div className="flex flex-col items-center text-center">
                  <div
                    ref={handshakeRef}
                    className="relative flex w-full max-w-[256px] items-center justify-between py-2"
                  >
                    <div
                      ref={appNodeRef}
                      className="relative z-10 flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-card p-1 shadow-xs"
                    >
                      <UserAvatar
                        src={app.icon_url}
                        name={app.name}
                        size="lg"
                        className="h-12 w-12 rounded-xl"
                      />
                    </div>

                    <div
                      ref={ssoNodeRef}
                      className="relative z-10 flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-foreground text-background shadow-xs"
                    >
                      <ShieldCheck className="h-6 w-6" strokeWidth={1.85} />
                    </div>

                    <AnimatedBeam
                      containerRef={handshakeRef}
                      fromRef={appNodeRef}
                      toRef={ssoNodeRef}
                      curvature={-28}
                      duration={2.8}
                      delay={0}
                      pathColor="#71717a"
                      pathOpacity={0.22}
                      gradientStartColor="#10b981"
                      gradientStopColor="#a1a1aa"
                    />
                    <AnimatedBeam
                      containerRef={handshakeRef}
                      fromRef={appNodeRef}
                      toRef={ssoNodeRef}
                      curvature={28}
                      reverse
                      duration={2.8}
                      delay={0.5}
                      pathColor="#71717a"
                      pathOpacity={0.22}
                      gradientStartColor="#a1a1aa"
                      gradientStopColor="#10b981"
                    />
                  </div>

                  <h1 className="mt-4 text-xl font-semibold tracking-tight text-foreground">
                    {app.name}
                  </h1>
                  <p className="mt-1 text-sm text-muted-foreground">
                    请求访问你的 PrimeSSO 账号
                  </p>

                  {user && (
                    <div className="mt-3.5 inline-flex max-w-full items-center gap-2 rounded-full border border-border bg-muted/50 py-1 pl-1 pr-3 text-xs shadow-xs">
                      <UserAvatar
                        src={user.face_url}
                        name={user.nickname || user.username}
                        size="sm"
                        className="h-5 w-5 text-[10px]"
                      />
                      <span className="truncate font-medium text-foreground">
                        {user.nickname || user.username}
                      </span>
                      <span className="truncate font-mono text-[11px] text-muted-foreground">
                        @{user.username}
                      </span>
                    </div>
                  )}

                  {(app.description || homepageHost) && (
                    <div className="mt-3 flex flex-col items-center gap-2">
                      {app.description && (
                        <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">
                          {app.description}
                        </p>
                      )}
                      {homepageHost && app.homepage_url && (
                        <a
                          href={app.homepage_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center"
                        >
                          <Badge
                            variant="secondary"
                            className="gap-1 font-normal hover:bg-secondary/80"
                          >
                            <span>{homepageHost}</span>
                            <ExternalLink className="h-3 w-3 opacity-70" />
                          </Badge>
                        </a>
                      )}
                    </div>
                  )}
                </div>

                {/* Structured permission checklist */}
                <div className="mt-6 rounded-xl border border-border bg-muted/30">
                  <div className="border-b border-border/70 px-4 py-2.5">
                    <p className="text-xs font-medium text-muted-foreground">
                      此应用请求以下权限
                    </p>
                  </div>
                  <ul className="divide-y divide-border/60">
                    {scopes.map((scope, index) => {
                      const meta = SCOPE_DESCRIPTIONS[scope];
                      return (
                        <li key={scope}>
                          <BlurFade
                            delay={0.04 + index * 0.05}
                            yOffset={6}
                            className="flex items-start gap-2.5 px-4 py-3 text-left"
                          >
                            <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                              <Check className="h-2.5 w-2.5" strokeWidth={2.5} />
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-medium text-foreground">
                                  {meta?.title ?? scope}
                                </span>
                                {meta && (
                                  <span className="font-mono text-[11px] text-muted-foreground">
                                    {scope}
                                  </span>
                                )}
                              </div>
                              {meta?.description && (
                                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                                  {meta.description}
                                </p>
                              )}
                            </div>
                          </BlurFade>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                {/* Actions */}
                <div className="mt-6 flex items-center gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={submitting}
                    onClick={handleDeny}
                    className="h-10 flex-1 shadow-xs"
                  >
                    拒绝
                  </Button>
                  <ShimmerButton
                    type="button"
                    loading={submitting}
                    onClick={handleConsent}
                    className="h-10 flex-1"
                  >
                    同意授权
                  </ShimmerButton>
                </div>

                {redirectHost && (
                  <p className="mt-4 text-center text-[11px] text-muted-foreground">
                    授权后将跳转至{' '}
                    <span className="font-mono text-foreground/80">
                      {redirectHost}
                    </span>
                  </p>
                )}
              </div>
            ) : null}
          </div>
        </BlurFade>
      </main>

      <footer className="relative z-10 py-5 text-center text-xs text-muted-foreground">
        © 2022–{year} Delbert · PrimeSSO
      </footer>
    </div>
  );
}
