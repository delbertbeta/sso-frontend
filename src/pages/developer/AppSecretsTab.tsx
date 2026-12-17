import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  Check,
  KeyRound,
  Plus,
  Terminal,
} from 'lucide-react';
import { toast } from 'sonner';
import { createAppSecret, getAppSecrets } from '$api/request';
import type { AppSecret } from '$typings/app';
import { BlurFade } from '@/components/magicui/blur-fade';
import { BorderBeam } from '@/components/magicui/border-beam';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CopyButton } from '@/components/ui/copy-button';
import { useAppDetailContext } from './AppDetailLayout';

dayjs.extend(utc);

export function AppSecretsTab() {
  const { app, reloadApp } = useAppDetailContext();

  const [secrets, setSecrets] = useState<AppSecret[]>(app.application_secrets);
  const [newSecret, setNewSecret] = useState<AppSecret | null>(null);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    setSecrets(app.application_secrets);
  }, [app.application_secrets]);

  const authorizePath = `${window.location.origin}/auth/login`;

  const handleGenerateSecret = async () => {
    if (generating) return;
    setGenerating(true);
    try {
      const secretRes = await createAppSecret(app.id);
      if (secretRes.isErr) {
        toast.error(secretRes.response.msg || '生成新密钥失败');
        return;
      }

      const listRes = await getAppSecrets(app.id);
      if (listRes.isErr) {
        toast.error(listRes.response.msg || '刷新密钥列表失败');
      } else {
        setSecrets(listRes.response.data.application_secrets);
      }

      setNewSecret(secretRes.response.data.application_secret);
      toast.success('新密钥已生成，请立即妥善保存');
      void reloadApp();
    } catch {
      toast.error('网络错误，请重试');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <BlurFade yOffset={6} duration={0.2} className="space-y-6">
      <section className="rounded-xl border border-border bg-card p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Terminal
              className="h-4 w-4 text-muted-foreground"
              strokeWidth={1.75}
            />
            <h2 className="text-base font-semibold text-foreground">
              OIDC 集成信息
            </h2>
          </div>
          <Badge variant="secondary">OAuth 2.0 / OIDC</Badge>
        </div>

        <dl className="divide-y divide-border/70 rounded-lg border border-border bg-muted/30">
          <div className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <dt className="shrink-0 text-xs font-medium text-muted-foreground">
              Client ID
            </dt>
            <dd className="flex min-w-0 items-center justify-between gap-2 sm:justify-end">
              <code className="truncate font-mono text-xs text-foreground">
                {app.id}
              </code>
              <CopyButton value={app.id} label="复制" size="sm" className="shrink-0" />
            </dd>
          </div>

          <div className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <dt className="shrink-0 text-xs font-medium text-muted-foreground">
              授权页面路径
            </dt>
            <dd className="flex min-w-0 items-center justify-between gap-2 sm:justify-end">
              <code className="truncate font-mono text-xs text-foreground">
                {authorizePath}
              </code>
              <CopyButton
                value={authorizePath}
                label="复制"
                size="sm"
                className="shrink-0"
              />
            </dd>
          </div>

          <div className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <dt className="shrink-0 text-xs font-medium text-muted-foreground">
              回调地址数量
            </dt>
            <dd className="flex items-center justify-between gap-3 sm:justify-end">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium tabular-nums text-foreground">
                  {app.redirect_uris.length} 个已配置
                </span>
                <Link
                  to={`/developer/apps/${app.id}/general`}
                  className="text-xs text-primary underline-offset-4 hover:underline"
                >
                  管理
                </Link>
              </div>
              {app.redirect_uris.length > 0 && (
                <CopyButton
                  value={app.redirect_uris.join('\n')}
                  label="复制地址"
                  size="sm"
                  className="shrink-0"
                />
              )}
            </dd>
          </div>
        </dl>
      </section>

      <section className="rounded-xl border border-border bg-card p-6 space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-foreground">应用密钥</h2>
            <p className="text-sm text-muted-foreground">
              Client Secret 用于服务端安全换取访问令牌，请勿在前端代码或公开仓库中泄露。
            </p>
          </div>

          <Button
            variant="default"
            size="sm"
            loading={generating}
            onClick={handleGenerateSecret}
            className="w-full shrink-0 sm:w-auto"
          >
            <Plus className="h-4 w-4" strokeWidth={1.75} />
            生成新密钥
          </Button>
        </div>

        <AnimatePresence initial={false}>
          {newSecret && (
            <motion.div
              key={newSecret.id}
              initial={{ opacity: 0, scale: 0.98, y: -4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
              role="status"
              className="relative overflow-hidden rounded-xl border border-warning/40 bg-warning-soft/80 p-4 sm:p-5"
            >
              <BorderBeam
                size={96}
                duration={7}
                colorFrom="#f59e0b"
                colorTo="#2563eb"
                borderWidth={1.5}
              />

              <div className="relative z-10 space-y-3">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle
                    className="mt-0.5 h-4 w-4 shrink-0 text-warning"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <p className="text-sm font-medium leading-snug text-foreground">
                    新密钥仅完整展示一次，离开页面后将无法再次查看，请立即妥善保存
                  </p>
                </div>

                <div className="flex flex-col gap-2.5 rounded-lg border border-warning/30 bg-card/95 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between">
                  <code className="select-all break-all font-mono text-sm font-medium text-foreground">
                    {newSecret.secret}
                  </code>
                  <CopyButton
                    value={newSecret.secret}
                    label="复制密钥"
                    size="sm"
                    className="w-full shrink-0 sm:w-auto"
                  />
                </div>

                <div className="flex justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setNewSecret(null)}
                  >
                    <Check className="h-3.5 w-3.5" strokeWidth={1.75} />
                    我已保存
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {secrets.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/20 px-6 py-10 text-center">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground">
              <KeyRound className="h-5 w-5" strokeWidth={1.75} />
            </div>
            <p className="text-sm font-medium text-foreground">暂无应用密钥</p>
            <p className="mt-1 text-xs text-muted-foreground">
              点击右上角「生成新密钥」为该应用创建客户端密钥。
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border">
            {secrets.map((secret) => (
              <li
                key={secret.id}
                className="flex flex-col gap-2 bg-background/40 px-4 py-3.5 transition-colors hover:bg-muted/40 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground">
                    <KeyRound className="h-4 w-4" strokeWidth={1.75} />
                  </span>
                  <code className="break-all font-mono text-sm text-foreground">
                    {secret.secret}
                  </code>
                </div>

                <span className="shrink-0 pl-11 text-xs tabular-nums text-muted-foreground sm:pl-0">
                  创建时间：
                  {dayjs.utc(secret.created_at).local().format('YYYY-MM-DD HH:mm')}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </BlurFade>
  );
}
