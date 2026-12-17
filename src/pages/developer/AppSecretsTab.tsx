import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  KeyRound,
  Link2,
  Plus,
  ShieldAlert,
  Terminal,
} from 'lucide-react';
import { toast } from 'sonner';
import { createAppSecret, getAppSecrets } from '$api/request';
import type { AppSecret } from '$typings/app';
import { BlurFade } from '@/components/magicui/blur-fade';
import { ShineBorder } from '@/components/magicui/shine-border';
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
      <section className="rounded-xl border border-border bg-card p-6 shadow-xs">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/50 text-foreground">
              <Terminal className="h-4 w-4" strokeWidth={1.75} />
            </span>
            <div className="space-y-0.5">
              <h2 className="text-base font-semibold tracking-tight text-foreground">
                OIDC 集成信息
              </h2>
              <p className="text-xs text-muted-foreground">
                服务端接入 OAuth 2.0 / OIDC 所需的客户端标识、授权入口与回调白名单。
              </p>
            </div>
          </div>
          <Badge variant="outline" className="font-mono text-[11px]">
            OAuth 2.0 / OIDC
          </Badge>
        </div>

        <dl className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-muted/25">
          <div className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <dt className="shrink-0 font-mono text-xs font-medium text-muted-foreground">
              Client ID
            </dt>
            <dd className="flex min-w-0 items-center justify-between gap-2.5 sm:justify-end">
              <code className="truncate rounded-md border border-border/80 bg-card px-2 py-0.5 font-mono text-xs text-foreground">
                {app.id}
              </code>
              <CopyButton
                value={app.id}
                label="复制"
                size="sm"
                className="shrink-0"
              />
            </dd>
          </div>

          <div className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <dt className="shrink-0 text-xs font-medium text-muted-foreground">
              授权入口
            </dt>
            <dd className="flex min-w-0 items-center justify-between gap-2.5 sm:justify-end">
              <code className="truncate rounded-md border border-border/80 bg-card px-2 py-0.5 font-mono text-xs text-foreground">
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

          <div className="space-y-2.5 px-4 py-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <dt className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <span>已配置回调地址</span>
                <span className="inline-flex min-w-5 items-center justify-center rounded-full border border-border bg-card px-1.5 py-0.5 font-mono text-[11px] leading-none tabular-nums text-foreground">
                  {app.redirect_uris.length}
                </span>
              </dt>
              <dd className="flex items-center justify-between gap-3 sm:justify-end">
                <Link
                  to={`/developer/apps/${app.id}/general`}
                  className="text-xs font-medium text-foreground underline-offset-4 transition-colors hover:text-muted-foreground hover:underline"
                >
                  管理回调地址
                </Link>
                {app.redirect_uris.length > 0 && (
                  <CopyButton
                    value={app.redirect_uris.join('\n')}
                    label="复制全部"
                    size="sm"
                    className="shrink-0"
                  />
                )}
              </dd>
            </div>

            {app.redirect_uris.length > 0 && (
              <ul className="space-y-1.5">
                {app.redirect_uris.map((uri) => (
                  <li
                    key={uri}
                    className="flex items-center justify-between gap-2 rounded-md border border-border/80 bg-card px-2.5 py-1.5"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <Link2
                        className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                      <code className="truncate font-mono text-xs text-foreground">
                        {uri}
                      </code>
                    </div>
                    <CopyButton
                      value={uri}
                      size="icon"
                      className="h-6 w-6 shrink-0"
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </dl>
      </section>

      <section className="space-y-5 rounded-xl border border-border bg-card p-6 shadow-xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold tracking-tight text-foreground">
                应用密钥
              </h2>
              <span className="inline-flex min-w-5 items-center justify-center rounded-full border border-border bg-muted/60 px-1.5 py-0.5 font-mono text-[11px] leading-none font-medium tabular-nums text-muted-foreground">
                {secrets.length}
              </span>
            </div>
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
              className="relative overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 p-4 text-zinc-50 shadow-lg sm:p-5"
            >
              <ShineBorder
                borderWidth={1.5}
                duration={10}
                shineColor={['#10b981', '#a1a1aa', '#34d399']}
              />

              <div className="relative z-10 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-400">
                    <ShieldAlert
                      className="h-3.5 w-3.5 shrink-0"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    一次性明文密钥
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-zinc-400">
                    创建于{' '}
                    {dayjs
                      .utc(newSecret.created_at)
                      .local()
                      .format('YYYY-MM-DD HH:mm')}
                  </span>
                </div>

                <p className="text-sm leading-relaxed text-zinc-200">
                  新密钥仅完整展示一次，离开页面后将无法再次查看，请立即复制到安全位置保存。
                </p>

                <div className="flex flex-col gap-2.5 rounded-lg border border-zinc-800 bg-zinc-900/90 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between">
                  <code className="select-all break-all font-mono text-sm font-medium text-zinc-50">
                    {newSecret.secret}
                  </code>
                  <CopyButton
                    value={newSecret.secret}
                    label="复制密钥"
                    size="sm"
                    className="w-full shrink-0 border-zinc-700 bg-zinc-900 text-zinc-100 hover:bg-zinc-800 hover:text-white sm:w-auto"
                  />
                </div>

                <div className="flex justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setNewSecret(null)}
                    className="border-zinc-700 bg-zinc-900 text-zinc-100 hover:border-zinc-600 hover:bg-zinc-800 hover:text-white"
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
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground shadow-xs">
              <KeyRound className="h-4 w-4" strokeWidth={1.75} />
            </div>
            <p className="text-sm font-medium text-foreground">暂无应用密钥</p>
            <p className="mt-1 text-xs text-muted-foreground">
              点击右上角「生成新密钥」为该应用创建客户端密钥。
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
            {secrets.map((secret) => (
              <li
                key={secret.id}
                className="flex flex-col gap-2 px-4 py-3.5 transition-colors hover:bg-muted/35 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/50 text-muted-foreground">
                    <KeyRound className="h-4 w-4" strokeWidth={1.75} />
                  </span>
                  <code className="break-all font-mono text-sm text-foreground">
                    {secret.secret}
                  </code>
                </div>

                <span className="shrink-0 pl-11 text-xs tabular-nums text-muted-foreground sm:pl-0">
                  创建于{' '}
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
