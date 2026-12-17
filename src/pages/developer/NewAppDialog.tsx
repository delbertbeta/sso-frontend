import { toast } from 'sonner';
import { createApp } from '$api/request';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { AppForm, type AppFormValues } from './AppForm';

export interface NewAppDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: () => void;
}

export function NewAppDialog({
  open,
  onOpenChange,
  onCreated,
}: NewAppDialogProps) {
  const handleCreate = async (values: AppFormValues & { icon_id?: string }) => {
    try {
      const res = await createApp({
        name: values.name,
        description: values.description,
        homepage_url: values.homepage_url,
        redirect_uris: values.redirect_uris,
        icon_id: values.icon_id ?? '',
      });

      if (res.isErr) {
        toast.error(res.response.msg || '创建应用失败');
        throw new Error(res.response.msg || '创建应用失败');
      }

      toast.success('应用创建成功');
      onCreated();
      onOpenChange(false);
    } catch (err) {
      if (!(err instanceof Error && err.message)) {
        toast.error('网络错误，请重试');
      }
      throw err;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        preventOutsideClose={true}
        className="max-h-[90vh] overflow-y-auto sm:max-w-lg"
      >
        <DialogHeader className="mb-5 border-b border-border/70 pb-4">
          <DialogTitle>新建应用</DialogTitle>
          <DialogDescription>
            注册一个新的 OIDC 客户端应用以接入 PrimeSSO 统一身份认证。
          </DialogDescription>
        </DialogHeader>

        <AppForm
          iconRequired={true}
          submitLabel="创建应用"
          onSubmit={handleCreate}
        />
      </DialogContent>
    </Dialog>
  );
}
