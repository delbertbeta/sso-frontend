import { useEffect, useState, type FormEvent } from 'react';
import { Info, Mail, Pencil } from 'lucide-react';
import { toast } from 'sonner';
import { patchSelfInfo } from '$api/request';
import { uploadImageFile } from '$utils/image';
import { useAuth } from '@/context/auth-context';
import { BlurFade } from '@/components/magicui/blur-fade';
import { ImageUploadAvatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { CopyButton } from '@/components/ui/copy-button';
import {
  FieldError,
  Input,
  Label,
  Textarea,
} from '@/components/ui/input';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

export function ProfileTab() {
  const { user, refreshUser } = useAuth();

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [nickname, setNickname] = useState(user?.nickname ?? '');
  const [selfInfo, setSelfInfo] = useState(user?.self_info ?? '');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [nicknameError, setNicknameError] = useState('');

  useEffect(() => {
    if (!editing && user) {
      setNickname(user.nickname ?? '');
      setSelfInfo(user.self_info ?? '');
    }
  }, [user, editing]);

  const startEdit = () => {
    setNickname(user?.nickname ?? '');
    setSelfInfo(user?.self_info ?? '');
    setSelectedFile(null);
    setNicknameError('');
    setEditing(true);
  };

  const cancelEdit = () => {
    setNickname(user?.nickname ?? '');
    setSelfInfo(user?.self_info ?? '');
    setSelectedFile(null);
    setNicknameError('');
    setEditing(false);
  };

  const validateNickname = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return '请输入用户名';
    if (trimmed.length > 24) return '用户名长度不能超过 24 个字符';
    return '';
  };

  const handleSave = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!editing || saving) return;

    const err = validateNickname(nickname);
    setNicknameError(err);
    if (err) return;

    setSaving(true);
    try {
      let faceId: string | undefined;
      if (selectedFile) {
        faceId = await uploadImageFile(selectedFile);
      }

      const payload: {
        nickname: string;
        self_info: string;
        face_id?: string;
      } = {
        nickname: nickname.trim(),
        self_info: selfInfo.trim(),
      };
      if (faceId) {
        payload.face_id = faceId;
      }

      const res = await patchSelfInfo(payload);
      if (res.isErr) {
        toast.error(res.response.msg || '保存个人资料失败');
        return;
      }

      await refreshUser({ silent: true });
      toast.success('个人资料已更新');
      setSelectedFile(null);
      setEditing(false);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : '保存个人资料失败，请稍后重试'
      );
    } finally {
      setSaving(false);
    }
  };

  const displayName = user?.nickname || user?.username || '用户';

  return (
    <BlurFade>
      <div className="max-w-2xl overflow-hidden rounded-xl border border-border bg-card shadow-xs">
        {/* Part 1: Avatar header row */}
        <div className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <ImageUploadAvatar
              src={user?.face_url}
              name={displayName}
              editable={editing}
              onFileSelect={setSelectedFile}
              fallbackType="user"
            />
            <div className="min-w-0 space-y-0.5">
              <p className="truncate text-base font-semibold tracking-tight text-foreground">
                {displayName}
              </p>
              {user?.email ? (
                <p className="truncate text-sm text-muted-foreground">
                  {user.email}
                </p>
              ) : user?.username ? (
                <p className="truncate font-mono text-xs text-muted-foreground">
                  @{user.username}
                </p>
              ) : null}
              {editing && (
                <p
                  className={cn(
                    'text-xs',
                    selectedFile
                      ? 'font-medium text-success'
                      : 'text-muted-foreground'
                  )}
                >
                  {selectedFile
                    ? `已选择新头像：${selectedFile.name}`
                    : '点击头像可更换图片'}
                </p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 self-start sm:self-center">
            {editing ? (
              <>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={cancelEdit}
                  disabled={saving}
                >
                  取消
                </Button>
                <Button
                  type="button"
                  size="sm"
                  loading={saving}
                  onClick={() => {
                    void handleSave();
                  }}
                >
                  保存
                </Button>
              </>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={startEdit}
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>编辑资料</span>
              </Button>
            )}
          </div>
        </div>

        <hr className="border-border" />

        {/* Part 2: Form fields */}
        <form onSubmit={handleSave} className="space-y-5 p-6">
          {/* Read-only 2-column grid: ID & Email */}
          <div
            className={cn(
              'grid grid-cols-1 gap-5',
              user?.email && 'sm:grid-cols-2'
            )}
          >
            {/* ID (username) */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5">
                <Label htmlFor="profile-username">ID</Label>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      aria-label="ID 说明"
                      className="inline-flex cursor-help items-center text-muted-foreground transition-colors hover:text-foreground"
                    >
                      <Info className="h-3.5 w-3.5" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>ID 注册后无法修改</TooltipContent>
                </Tooltip>
              </div>
              <div className="flex items-center gap-2">
                <Input
                  id="profile-username"
                  value={user?.username ?? ''}
                  readOnly
                  disabled
                  className="font-mono"
                />
                {user?.username && (
                  <CopyButton value={user.username} size="icon" />
                )}
              </div>
            </div>

            {/* Email - read-only if present */}
            {user?.email && (
              <div className="space-y-1.5">
                <Label htmlFor="profile-email">邮箱</Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="profile-email"
                    value={user.email}
                    readOnly
                    disabled
                    className="pl-9"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Nickname */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="profile-nickname" required={editing}>
                用户名
              </Label>
              {editing && (
                <span className="text-xs tabular-nums text-muted-foreground">
                  {nickname.trim().length}/24
                </span>
              )}
            </div>
            <Input
              id="profile-nickname"
              value={nickname}
              disabled={!editing || saving}
              maxLength={24}
              placeholder="输入你的显示名称"
              error={Boolean(nicknameError)}
              onChange={(e) => {
                const next = e.target.value;
                setNickname(next);
                if (nicknameError) {
                  setNicknameError(validateNickname(next));
                }
              }}
            />
            <FieldError message={nicknameError} />
          </div>

          {/* Self info */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="profile-self-info">个人签名</Label>
              <span className="text-xs tabular-nums text-muted-foreground">
                {selfInfo.length}/100
              </span>
            </div>
            <Textarea
              id="profile-self-info"
              value={selfInfo}
              disabled={!editing || saving}
              maxLength={100}
              rows={3}
              placeholder={editing ? '介绍一下你自己...' : '暂未设置个人签名'}
              onChange={(e) => setSelfInfo(e.target.value)}
            />
          </div>
        </form>
      </div>
    </BlurFade>
  );
}
