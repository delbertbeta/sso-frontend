import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Blocks,
  ExternalLink,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { getAppList } from '$api/request';
import type { AppListItem } from '$typings/app';
import { BlurFade } from '@/components/magicui/blur-fade';
import { MagicCard } from '@/components/magicui/magic-card';
import { Ripple } from '@/components/magicui/ripple';
import { UserAvatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { CopyButton } from '@/components/ui/copy-button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { NewAppDialog } from './NewAppDialog';

function formatHomepageHost(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    const path = parsed.pathname === '/' ? '' : parsed.pathname.replace(/\/+$/, '');
    return `${parsed.host}${path}`;
  } catch {
    return rawUrl;
  }
}

function AppCardSkeleton() {
  return (
    <div className="space-y-4 rounded-xl border border-border bg-card p-5 shadow-xs">
      <div className="flex items-start gap-3.5">
        <Skeleton className="h-12 w-12 shrink-0 rounded-xl" />
        <div className="min-w-0 flex-1 space-y-2 pt-0.5">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-3.5 w-full" />
          <Skeleton className="h-3.5 w-2/3" />
        </div>
      </div>
      <Skeleton className="h-9 w-full rounded-lg" />
      <div className="flex items-center justify-between border-t border-border/70 pt-3.5">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-8 w-24 rounded-lg" />
      </div>
    </div>
  );
}

export function DeveloperPage() {
  const [apps, setApps] = useState<AppListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  const fetchApps = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getAppList();
      if (res.isErr) {
        toast.error(res.response.msg || '获取应用列表失败');
        return;
      }
      setApps(res.response.data.applications ?? []);
    } catch {
      toast.error('网络错误，无法加载应用列表');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchApps();
  }, [fetchApps]);

  const filteredApps = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return apps;
    return apps.filter(
      (app) =>
        app.name.toLowerCase().includes(q) ||
        app.description.toLowerCase().includes(q) ||
        app.id.toLowerCase().includes(q)
    );
  }, [apps, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            开发者中心
          </h1>
          <p className="text-sm text-muted-foreground">
            创建并管理接入 PrimeSSO 的 OIDC 客户端应用与凭据。
          </p>
        </div>

        <Button
          onClick={() => setCreateOpen(true)}
          className="w-full shrink-0 sm:w-auto"
        >
          <Plus className="h-4 w-4" strokeWidth={1.75} />
          新建应用
        </Button>
      </div>

      {!loading && apps.length > 0 && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜索应用名称、描述或 Client ID..."
              aria-label="搜索应用"
              className="pl-9 pr-8 shadow-xs"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="清除搜索"
                className="pressable absolute top-1/2 right-1.5 inline-flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
            )}
          </div>

          <span className="inline-flex w-fit items-center rounded-full border border-border bg-muted/60 px-2.5 py-1 text-xs font-medium tabular-nums text-muted-foreground">
            {search.trim()
              ? `匹配 ${filteredApps.length} / ${apps.length} 个应用`
              : `共 ${apps.length} 个应用`}
          </span>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <AppCardSkeleton />
          <AppCardSkeleton />
          <AppCardSkeleton />
          <AppCardSkeleton />
        </div>
      ) : apps.length === 0 ? (
        <BlurFade yOffset={6} duration={0.22}>
          <div className="flex flex-col items-center justify-center overflow-hidden rounded-xl border border-dashed border-border bg-card/70 px-6 py-12 text-center shadow-xs">
            <div className="relative mb-2 flex h-44 w-44 items-center justify-center">
              <Ripple
                mainCircleSize={68}
                numCircles={4}
                className="opacity-85"
              />
              <div className="relative z-10 flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-card text-foreground shadow-xs">
                <Blocks className="h-5 w-5" strokeWidth={1.75} />
              </div>
            </div>
            <h2 className="text-base font-semibold tracking-tight text-foreground">
              还没有创建任何应用
            </h2>
            <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">
              注册一个 OIDC 客户端应用以获取 Client ID 与密钥，快速为您的服务接入
              PrimeSSO 统一身份认证。
            </p>
            <Button onClick={() => setCreateOpen(true)} className="mt-6">
              <Plus className="h-4 w-4" strokeWidth={1.75} />
              创建第一个应用
            </Button>
          </div>
        </BlurFade>
      ) : filteredApps.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-card px-6 py-12 text-center shadow-xs">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-muted/50 text-muted-foreground">
            <Search className="h-4 w-4" strokeWidth={1.75} />
          </div>
          <p className="text-sm font-medium text-foreground">未找到匹配的应用</p>
          <p className="mt-1 text-xs text-muted-foreground">
            尝试更换关键词或清除筛选条件
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSearch('')}
            className="mt-4"
          >
            清除搜索
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredApps.map((app, index) => (
            <BlurFade
              key={app.id}
              delay={Math.min(index * 0.04, 0.2)}
              yOffset={6}
              duration={0.22}
              className="h-full"
            >
              <div className="h-full transition-transform duration-200 ease-out [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5">
                <MagicCard className="h-full shadow-xs">
                  <div className="flex h-full flex-col justify-between gap-4 p-5">
                    <div className="space-y-3.5">
                      <div className="flex items-start gap-3.5">
                        <UserAvatar
                          src={app.icon_url}
                          name={app.name}
                          size="lg"
                          className="shrink-0 rounded-xl ring-1 ring-border/70"
                        />
                        <div className="min-w-0 flex-1">
                          <h2 className="truncate text-base font-semibold tracking-tight text-foreground">
                            {app.name}
                          </h2>
                          <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                            {app.description}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 rounded-lg border border-border/80 bg-muted/45 px-2.5 py-1.5">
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
                        <CopyButton
                          value={app.id}
                          size="icon"
                          className="h-7 w-7 shrink-0"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 border-t border-border/70 pt-3.5">
                      <a
                        href={app.homepage_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={app.homepage_url}
                        className="inline-flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
                      >
                        <ExternalLink
                          className="h-3.5 w-3.5 shrink-0"
                          strokeWidth={1.75}
                        />
                        <span className="truncate font-mono">
                          {formatHomepageHost(app.homepage_url)}
                        </span>
                      </a>

                      <Button
                        variant="outline"
                        size="sm"
                        asChild
                        className="group/manage shrink-0"
                      >
                        <Link to={`/developer/apps/${app.id}/general`}>
                          管理应用
                          <ArrowRight
                            className="h-3.5 w-3.5 transition-transform duration-150 ease-out [@media(hover:hover)_and_(pointer:fine)]:group-hover/manage:translate-x-0.5"
                            strokeWidth={1.75}
                          />
                        </Link>
                      </Button>
                    </div>
                  </div>
                </MagicCard>
              </div>
            </BlurFade>
          ))}
        </div>
      )}

      <NewAppDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={fetchApps}
      />
    </div>
  );
}
