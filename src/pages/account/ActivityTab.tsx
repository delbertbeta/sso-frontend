import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AppWindow,
  ChevronLeft,
  ChevronRight,
  KeyRound,
  LogIn,
  LogOut,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  getUserActivity,
  type ActivityStats,
  type AuditLogItem,
} from '$api/request';
import { BlurFade } from '@/components/magicui/blur-fade';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { SegmentedTabs, type TabItem } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import {
  describeAuditEvent,
  formatTimeAbsolute,
  formatTimeRelative,
  parseUserAgentShort,
} from '@/utils/activity';

const PAGE_SIZE = 15;

const CATEGORY_TABS: TabItem[] = [
  { id: 'all', label: '全部' },
  { id: 'login', label: '登录与登出' },
  { id: 'oidc', label: '应用授权' },
  { id: 'security', label: '安全变更' },
];

function EventIcon({ item }: { item: AuditLogItem }) {
  if (item.status === 'failed') {
    return <ShieldAlert className="h-4 w-4 text-destructive" strokeWidth={1.85} />;
  }
  if (item.event_type === 'login.success') {
    return <LogIn className="h-4 w-4 text-foreground" strokeWidth={1.85} />;
  }
  if (item.event_type === 'logout') {
    return <LogOut className="h-4 w-4 text-muted-foreground" strokeWidth={1.85} />;
  }
  if (item.event_type === 'oidc.authorize') {
    return <AppWindow className="h-4 w-4 text-foreground" strokeWidth={1.85} />;
  }
  if (item.event_type.startsWith('api_key.')) {
    return <KeyRound className="h-4 w-4 text-foreground" strokeWidth={1.85} />;
  }
  return <ShieldCheck className="h-4 w-4 text-foreground" strokeWidth={1.85} />;
}

export function ActivityTab() {
  const [category, setCategory] = useState('all');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<AuditLogItem[]>([]);
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState<ActivityStats | null>(null);
  const [loading, setLoading] = useState(true);

  const loadActivity = useCallback(async (cat: string, targetPage: number) => {
    setLoading(true);
    try {
      const res = await getUserActivity({
        category: cat,
        page: targetPage,
        page_size: PAGE_SIZE,
      });
      if (res.isErr) {
        toast.error(res.response.msg || '加载登录日志失败');
        return;
      }
      setItems(res.response.data.items ?? []);
      setTotal(res.response.data.total ?? 0);
      setStats(res.response.data.stats ?? null);
    } catch {
      toast.error('网络错误，无法加载登录日志');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadActivity(category, page);
  }, [category, page, loadActivity]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <BlurFade yOffset={6} duration={0.2} className="max-w-3xl space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SegmentedTabs
          items={CATEGORY_TABS}
          value={category}
          onChange={(next) => {
            setCategory(next);
            setPage(1);
          }}
          layoutId="activity-category-tabs"
        />

        {stats && (
          <div className="flex items-center gap-3 text-xs tabular-nums text-muted-foreground">
            <span>近 30 天登录 {stats.logins_30d} 次</span>
            {stats.failed_30d > 0 && (
              <span className="text-destructive">
                异常失败 {stats.failed_30d} 次
              </span>
            )}
          </div>
        )}
      </div>

      <section className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
        {loading ? (
          <div className="divide-y divide-border px-6">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="flex items-center justify-between gap-4 py-4">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-9 w-9 rounded-lg" />
                  <div className="space-y-1.5">
                    <Skeleton className="h-4 w-36" />
                    <Skeleton className="h-3 w-52" />
                  </div>
                </div>
                <Skeleton className="h-3.5 w-24" />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-muted/50 text-muted-foreground">
              <Activity className="h-5 w-5" strokeWidth={1.75} />
            </div>
            <p className="mt-3 text-sm font-medium text-foreground">
              暂无行为记录
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              登录、应用授权和关键安全变更会按时间顺序记录在此。
            </p>
          </div>
        ) : (
          <>
            <ul className="divide-y divide-border">
              {items.map((item) => {
                const { title, subtitle } = describeAuditEvent(item);
                const failed = item.status === 'failed';
                return (
                  <li
                    key={item.id}
                    className="flex flex-col gap-2 px-6 py-3.5 transition-colors hover:bg-muted/35 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <span
                        className={cn(
                          'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border',
                          failed
                            ? 'border-destructive/30 bg-destructive/10'
                            : 'border-border/70 bg-muted/50'
                        )}
                      >
                        <EventIcon item={item} />
                      </span>
                      <div className="min-w-0 space-y-0.5">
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
                            item.ip ? item.ip : null,
                            parseUserAgentShort(item.user_agent),
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 pl-12 text-left sm:pl-0 sm:text-right">
                      <p className="text-xs font-medium tabular-nums text-foreground/85">
                        {formatTimeRelative(item.created_at)}
                      </p>
                      <p className="text-[11px] tabular-nums text-muted-foreground">
                        {formatTimeAbsolute(item.created_at)}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>

            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-border px-6 py-3 text-xs text-muted-foreground">
                <span className="tabular-nums">
                  第 {page} / {totalPages} 页 · 共 {total} 条
                </span>
                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    上一页
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    下一页
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </BlurFade>
  );
}
