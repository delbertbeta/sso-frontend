import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ExternalLink, Link2Off, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import {
  getUserGrants,
  revokeUserGrant,
  type UserGrantItem,
} from '$api/request';
import { BlurFade } from '@/components/magicui/blur-fade';
import { UserAvatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  formatOidcScope,
  formatTimeAbsolute,
  formatTimeRelative,
} from '@/utils/activity';

function formatHost(raw: string): string {
  try {
    return new URL(raw).host;
  } catch {
    return raw;
  }
}

export function GrantsTab() {
  const [grants, setGrants] = useState<UserGrantItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmAppId, setConfirmAppId] = useState<string | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);

  const loadGrants = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getUserGrants();
      if (res.isErr) {
        toast.error(res.response.msg || '加载已授权应用失败');
        return;
      }
      setGrants(res.response.data.grants ?? []);
    } catch {
      toast.error('网络错误，无法加载已授权应用');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadGrants();
  }, [loadGrants]);

  const handleRevoke = async (appId: string, appName: string) => {
    setRevokingId(appId);
    try {
      const res = await revokeUserGrant(appId);
      if (res.isErr) {
        toast.error(res.response.msg || '撤销授权失败');
        return;
      }
      setGrants((prev) => prev.filter((item) => item.app_id !== appId));
      setConfirmAppId(null);
      toast.success(`已撤销 ${appName} 的访问授权`);
    } catch {
      toast.error('网络错误，请稍后重试');
    } finally {
      setRevokingId(null);
    }
  };

  return (
    <BlurFade yOffset={6} duration={0.2} className="max-w-3xl space-y-5">
      <section className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
        <div className="flex items-center justify-between gap-4 border-b border-border px-6 py-4">
          <div>
            <h2 className="text-base font-semibold tracking-tight text-foreground">
              已授权应用
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              撤销后会立即作废该应用的刷新令牌，下次访问需重新确认授权。
            </p>
          </div>
          {!loading && (
            <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
              共 {grants.length} 个
            </span>
          )}
        </div>

        {loading ? (
          <div className="divide-y divide-border px-6">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex items-center justify-between gap-4 py-4">
                <div className="flex items-center gap-3.5">
                  <Skeleton className="h-10 w-10 rounded-xl" />
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-48" />
                  </div>
                </div>
                <Skeleton className="h-8 w-20 rounded-lg" />
              </div>
            ))}
          </div>
        ) : grants.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-muted/50 text-muted-foreground">
              <ShieldCheck className="h-5 w-5" strokeWidth={1.75} />
            </div>
            <p className="mt-3 text-sm font-medium text-foreground">
              暂无已授权的应用
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              通过 PrimeSSO 登录其他应用后，授权记录会出现在这里。
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            <AnimatePresence initial={false}>
              {grants.map((grant) => {
                const isConfirming = confirmAppId === grant.app_id;
                const isRevoking = revokingId === grant.app_id;
                return (
                  <motion.li
                    key={grant.app_id}
                    layout
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, height: 0, overflow: 'hidden' }}
                    transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
                    className="flex flex-col gap-3 px-6 py-4 transition-colors hover:bg-muted/35 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-start gap-3.5">
                      <UserAvatar
                        src={grant.icon_url ?? undefined}
                        name={grant.app_name}
                        size="md"
                        className="mt-0.5 shrink-0 rounded-xl ring-1 ring-border/70"
                      />
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                          <p className="truncate text-sm font-medium text-foreground">
                            {grant.app_name}
                          </p>
                          <a
                            href={grant.homepage_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground transition-colors hover:text-foreground"
                          >
                            <span>{formatHost(grant.homepage_url)}</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>

                        <p className="text-xs text-muted-foreground">
                          权限：{grant.scopes.map(formatOidcScope).join('、')}
                        </p>

                        <p className="text-xs tabular-nums text-muted-foreground/80">
                          最近授权 {formatTimeRelative(grant.updated_at)}（
                          {formatTimeAbsolute(grant.updated_at)}）
                          {grant.active_token_count > 0 &&
                            ` · ${grant.active_token_count} 个有效令牌`}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center justify-end gap-2">
                      {isConfirming ? (
                        <>
                          <Button
                            size="sm"
                            variant="destructive"
                            loading={isRevoking}
                            onClick={() =>
                              handleRevoke(grant.app_id, grant.app_name)
                            }
                          >
                            确认撤销
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={isRevoking}
                            onClick={() => setConfirmAppId(null)}
                          >
                            取消
                          </Button>
                        </>
                      ) : (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setConfirmAppId(grant.app_id)}
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <Link2Off className="h-3.5 w-3.5" />
                          <span>撤销授权</span>
                        </Button>
                      )}
                    </div>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        )}
      </section>
    </BlurFade>
  );
}
