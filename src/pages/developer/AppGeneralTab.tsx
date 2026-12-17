import { useMemo } from 'react';
import { toast } from 'sonner';
import { patchApp } from '$api/request';
import { BlurFade } from '@/components/magicui/blur-fade';
import { useAppDetailContext } from './AppDetailLayout';
import { AppForm, type AppFormValues } from './AppForm';

export function AppGeneralTab() {
  const { app, reloadApp } = useAppDetailContext();

  const initialValues = useMemo<AppFormValues>(
    () => ({
      name: app.name,
      homepage_url: app.homepage_url,
      description: app.description,
      redirect_uris: app.redirect_uris,
    }),
    [app.name, app.homepage_url, app.description, app.redirect_uris]
  );

  const handleSave = async (values: AppFormValues & { icon_id?: string }) => {
    try {
      const res = await patchApp(app.id, {
        name: values.name,
        description: values.description,
        homepage_url: values.homepage_url,
        redirect_uris: values.redirect_uris,
        icon_id: values.icon_id || undefined,
      });

      if (res.isErr) {
        toast.error(res.response.msg || '保存应用配置失败');
        throw new Error(res.response.msg || '保存应用配置失败');
      }

      toast.success('应用配置已保存');
      await reloadApp();
    } catch (err) {
      if (!(err instanceof Error && err.message)) {
        toast.error('网络错误，请重试');
      }
      throw err;
    }
  };

  return (
    <BlurFade yOffset={6} duration={0.2}>
      <section className="rounded-xl border border-border bg-card p-6">
        <div className="mb-6 space-y-1 border-b border-border/70 pb-4">
          <h2 className="text-base font-semibold text-foreground">基础配置</h2>
          <p className="text-sm text-muted-foreground">
            管理应用的基本资料、图标以及允许的 OIDC 认证回调地址。
          </p>
        </div>

        <div className="max-w-2xl">
          <AppForm
            initialValues={initialValues}
            currentIconUrl={app.icon_url}
            iconRequired={false}
            submitLabel="保存更改"
            onSubmit={handleSave}
          />
        </div>
      </section>
    </BlurFade>
  );
}
