import { useCallback, useEffect, useState } from 'react';
import {
  Link,
  Outlet,
  useNavigate,
  useOutletContext,
  useParams,
} from 'react-router-dom';
import { ExternalLink, KeyRound, Settings2 } from 'lucide-react';
import { toast } from 'sonner';
import { getSingleApp } from '$api/request';
import type { AppWithSecrets } from '$typings/app';
import { UserAvatar } from '@/components/ui/avatar';
import { CopyButton } from '@/components/ui/copy-button';
import { Skeleton } from '@/components/ui/skeleton';
import { RouteTabs } from '@/components/ui/tabs';

export interface AppDetailContextValue {
  app: AppWithSecrets;
  reloadApp: () => Promise<void>;
}

export function useAppDetailContext(): AppDetailContextValue {
  return useOutletContext<AppDetailContextValue>();
}

function formatHomepageHost(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    const path = parsed.pathname === '/' ? '' : parsed.pathname.replace(/\/+$/, '');
    return `${parsed.host}${path}`;
  } catch {
    return rawUrl;
  }
}

function AppDetailSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-4 w-44" />
      <div className="rounded-xl border border-border bg-card p-5 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <Skeleton className="h-12 w-12 shrink-0 rounded-xl" />
            <div className="space-y-2">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-5 w-48 rounded-full" />
            </div>
          </div>
          <Skeleton className="h-10 w-60 rounded-lg" />
        </div>
      </div>
      <Skeleton className="h-10 w-64 rounded-xl" />
      <div className="max-w-2xl space-y-4 rounded-xl border border-border bg-card p-6 shadow-xs">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    </div>
  );
}

export function AppDetailLayout() {
  const { appId } = useParams<{ appId: string }>();
  const navigate = useNavigate();

  const [app, setApp] = useState<AppWithSecrets | null>(null);
  const [loading, setLoading] = useState(true);

  const loadApp = useCallback(
    async (isInitial: boolean) => {
      if (!appId) {
        toast.error('缺少应用 ID');
        navigate('/developer', { replace: true });
        return;
      }

      if (isInitial) {
        setLoading(true);
      }

      try {
        const res = await getSingleApp(appId);
        if (res.isErr) {
          toast.error(res.response.msg || '获取应用详情失败');
          if (isInitial) {
            navigate('/developer', { replace: true });
          }
          return;
        }
        setApp(res.response.data);
      } catch {
        toast.error('网络错误，无法加载应用详情');
        if (isInitial) {
          navigate('/developer', { replace: true });
        }
      } finally {
        if (isInitial) {
          setLoading(false);
        }
      }
    },
    [appId, navigate]
  );

  useEffect(() => {
    void loadApp(true);
  }, [loadApp]);

  const reloadApp = useCallback(async () => {
    await loadApp(false);
  }, [loadApp]);

  if (loading || !app || !appId) {
    return <AppDetailSkeleton />;
  }

  return (
    <div className="space-y-6">
      <nav
        aria-label="面包屑导航"
        className="flex items-center gap-2 text-sm text-muted-foreground"
      >
        <Link
          to="/developer"
          className="transition-colors hover:text-foreground"
        >
          开发者中心
        </Link>
        <span aria-hidden="true" className="text-muted-foreground/50">
          /
        </span>
        <span className="truncate font-medium text-foreground">{app.name}</span>
      </nav>

      <div className="rounded-xl border border-border bg-card p-5 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <UserAvatar
              src={app.icon_url}
              name={app.name}
              size="lg"
              className="shrink-0 rounded-xl ring-1 ring-border/70"
            />
            <div className="min-w-0 space-y-1.5">
              <h1 className="truncate text-xl font-semibold tracking-tight text-foreground">
                {app.name}
              </h1>
              <a
                href={app.homepage_url}
                target="_blank"
                rel="noopener noreferrer"
                title={app.homepage_url}
                className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-border/80 bg-muted/50 px-2.5 py-0.5 text-xs text-muted-foreground transition-colors hover:border-foreground/20 hover:text-foreground"
              >
                <ExternalLink
                  className="h-3 w-3 shrink-0"
                  strokeWidth={1.75}
                />
                <span className="truncate font-mono">
                  {formatHomepageHost(app.homepage_url)}
                </span>
              </a>
            </div>
          </div>

          <div className="flex max-w-full items-center justify-between gap-2.5 rounded-lg border border-border bg-muted/45 px-3 py-1.5 sm:shrink-0">
            <div className="flex min-w-0 items-center gap-2">
              <span className="shrink-0 font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Client ID
              </span>
              <span
                aria-hidden="true"
                className="h-3 w-px shrink-0 bg-border"
              />
              <code className="truncate font-mono text-xs text-foreground">
                {app.id}
              </code>
            </div>
            <CopyButton value={app.id} size="icon" className="h-7 w-7 shrink-0" />
          </div>
        </div>
      </div>

      <RouteTabs
        layoutId="app-detail-tabs"
        items={[
          {
            id: 'general',
            label: '基础配置',
            to: `/developer/apps/${appId}/general`,
            icon: <Settings2 className="h-4 w-4" strokeWidth={1.75} />,
          },
          {
            id: 'secrets',
            label: '密钥与集成',
            to: `/developer/apps/${appId}/secrets`,
            icon: <KeyRound className="h-4 w-4" strokeWidth={1.75} />,
            badge: app.application_secrets.length,
          },
        ]}
      />

      <Outlet context={{ app, reloadApp } satisfies AppDetailContextValue} />
    </div>
  );
}
