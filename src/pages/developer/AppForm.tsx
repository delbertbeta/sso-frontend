import {
  useEffect,
  useId,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Link2, Plus, X } from 'lucide-react';
import { toast } from 'sonner';
import { uploadImageFile } from '$utils/image';
import { ImageUploadAvatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { FieldError, Input, Label, Textarea } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export interface AppFormValues {
  name: string;
  homepage_url: string;
  description: string;
  redirect_uris: string[];
}

export interface AppFormProps {
  initialValues?: Partial<AppFormValues>;
  currentIconUrl?: string;
  iconRequired?: boolean;
  submitLabel: string;
  onSubmit: (values: AppFormValues & { icon_id?: string }) => Promise<void>;
}

type FieldErrors = Partial<
  Record<'icon' | 'name' | 'homepage_url' | 'description' | 'redirect_uris', string>
>;

function isValidHttpUrl(raw: string): boolean {
  if (!raw.startsWith('http://') && !raw.startsWith('https://')) {
    return false;
  }
  try {
    const parsed = new URL(raw);
    return (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      parsed.hostname.length > 0
    );
  } catch {
    return false;
  }
}

function validateRedirectUri(raw: string, existing: string[]): string | null {
  const value = raw.trim();
  if (!value) {
    return '请输入回调地址';
  }
  if (!value.startsWith('http://') && !value.startsWith('https://')) {
    return '回调地址必须以 http:// 或 https:// 开头';
  }
  if (value.length < 2 || value.length > 200) {
    return 'URL 长度需在 2 - 200 个字符之间';
  }
  if (!isValidHttpUrl(value)) {
    return '请输入合法的 URL 地址';
  }
  if (existing.includes(value)) {
    return '该回调地址已存在';
  }
  return null;
}

export function AppForm({
  initialValues,
  currentIconUrl,
  iconRequired = false,
  submitLabel,
  onSubmit,
}: AppFormProps) {
  const idPrefix = useId();

  const [name, setName] = useState(initialValues?.name ?? '');
  const [homepageUrl, setHomepageUrl] = useState(initialValues?.homepage_url ?? '');
  const [description, setDescription] = useState(initialValues?.description ?? '');
  const [redirectUris, setRedirectUris] = useState<string[]>(
    initialValues?.redirect_uris ?? []
  );
  const [uriInput, setUriInput] = useState('');
  const [uriInputError, setUriInputError] = useState<string | undefined>();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);

  const initialUrisKey = JSON.stringify(initialValues?.redirect_uris ?? []);

  useEffect(() => {
    if (!initialValues) return;
    setName(initialValues.name ?? '');
    setHomepageUrl(initialValues.homepage_url ?? '');
    setDescription(initialValues.description ?? '');
    setRedirectUris(initialValues.redirect_uris ?? []);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    initialValues?.name,
    initialValues?.homepage_url,
    initialValues?.description,
    initialUrisKey,
  ]);

  const handleAddUri = () => {
    const trimmed = uriInput.trim();
    const err = validateRedirectUri(trimmed, redirectUris);
    if (err) {
      setUriInputError(err);
      return;
    }
    setRedirectUris((prev) => [...prev, trimmed]);
    setUriInput('');
    setUriInputError(undefined);
    setErrors((prev) => ({ ...prev, redirect_uris: undefined }));
  };

  const handleUriKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddUri();
    }
  };

  const handleRemoveUri = (target: string) => {
    setRedirectUris((prev) => prev.filter((item) => item !== target));
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;

    let effectiveUris = redirectUris;
    const pendingUri = uriInput.trim();
    let pendingUriErr: string | undefined;

    if (pendingUri) {
      const err = validateRedirectUri(pendingUri, redirectUris);
      if (err) {
        pendingUriErr = err;
      } else {
        effectiveUris = [...redirectUris, pendingUri];
        setRedirectUris(effectiveUris);
        setUriInput('');
      }
    }

    const nextErrors: FieldErrors = {};

    if (iconRequired && !selectedFile) {
      nextErrors.icon = '请上传一个应用图标';
    }

    const trimmedName = name.trim();
    if (!trimmedName) {
      nextErrors.name = '请输入应用名称';
    } else if (trimmedName.length > 24) {
      nextErrors.name = '应用名称长度需在 1 - 24 个字符之间';
    }

    const trimmedHomepage = homepageUrl.trim();
    if (!trimmedHomepage) {
      nextErrors.homepage_url = '请输入应用主页 URL';
    } else if (trimmedHomepage.length > 200) {
      nextErrors.homepage_url = 'URL 长度需在 1 - 200 个字符之间';
    } else if (!isValidHttpUrl(trimmedHomepage)) {
      nextErrors.homepage_url = '必须是合法的 URL，需带 http:// 或 https:// 前缀';
    }

    const trimmedDescription = description.trim();
    if (!trimmedDescription) {
      nextErrors.description = '请输入应用描述';
    } else if (trimmedDescription.length > 250) {
      nextErrors.description = '应用描述长度需在 1 - 250 个字符之间';
    }

    if (effectiveUris.length === 0) {
      nextErrors.redirect_uris = '请至少添加一个认证回调 URL';
    } else {
      for (const uri of effectiveUris) {
        if (!uri.startsWith('http://') && !uri.startsWith('https://')) {
          nextErrors.redirect_uris = `"${uri}" 必须以 http:// 或 https:// 开头`;
          break;
        }
        if (uri.length < 2 || uri.length > 200 || !isValidHttpUrl(uri)) {
          nextErrors.redirect_uris = `"${uri}" 不是合法的回调 URL（长度需在 2 - 200 之间）`;
          break;
        }
      }
    }

    setUriInputError(pendingUriErr);
    setErrors(nextErrors);

    if (pendingUriErr || Object.keys(nextErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      let iconId: string | undefined;
      if (selectedFile) {
        try {
          iconId = await uploadImageFile(selectedFile);
        } catch (err) {
          toast.error(
            err instanceof Error ? err.message : '应用图标上传失败，请重试'
          );
          return;
        }
      }

      await onSubmit({
        name: trimmedName,
        homepage_url: trimmedHomepage,
        description: trimmedDescription,
        redirect_uris: effectiveUris,
        icon_id: iconId,
      });
      setSelectedFile(null);
    } catch {
      // Caller handles API error feedback; keep form state intact for retry.
    } finally {
      setSubmitting(false);
    }
  };

  const nameId = `${idPrefix}-name`;
  const homepageId = `${idPrefix}-homepage`;
  const descriptionId = `${idPrefix}-description`;
  const redirectUriId = `${idPrefix}-redirect-uri`;
  const descLen = description.length;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <div className="flex items-start gap-4">
        <div className="shrink-0">
          <ImageUploadAvatar
            src={currentIconUrl}
            name={name}
            editable={true}
            fallbackType="app"
            onFileSelect={(file) => {
              setSelectedFile(file);
              setErrors((prev) => ({ ...prev, icon: undefined }));
            }}
          />
          <p className="mt-1.5 text-center text-[11px] text-muted-foreground">
            {iconRequired ? '点击上传图标 *' : '点击更换图标'}
          </p>
        </div>

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor={nameId} required>
              应用名称
            </Label>
            <span className="text-[11px] tabular-nums text-muted-foreground">
              {name.length} / 24
            </span>
          </div>
          <Input
            id={nameId}
            value={name}
            disabled={submitting}
            maxLength={24}
            placeholder="例如：PrimeDocs"
            error={Boolean(errors.name)}
            onChange={(e) => {
              setName(e.target.value);
              if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
            }}
          />
          <FieldError message={errors.name} />
        </div>
      </div>

      {errors.icon && <FieldError message={errors.icon} className="-mt-2" />}

      <div className="space-y-1.5">
        <Label htmlFor={homepageId} required>
          应用主页 URL
        </Label>
        <Input
          id={homepageId}
          type="url"
          value={homepageUrl}
          disabled={submitting}
          maxLength={200}
          placeholder="https://app.example.com"
          className="font-mono text-xs"
          error={Boolean(errors.homepage_url)}
          onChange={(e) => {
            setHomepageUrl(e.target.value);
            if (errors.homepage_url) {
              setErrors((prev) => ({ ...prev, homepage_url: undefined }));
            }
          }}
        />
        <FieldError message={errors.homepage_url} />
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor={descriptionId} required>
            应用描述
          </Label>
          <span
            className={cn(
              'text-xs tabular-nums',
              descLen > 250 ? 'text-destructive' : 'text-muted-foreground'
            )}
          >
            {descLen} / 250
          </span>
        </div>
        <Textarea
          id={descriptionId}
          rows={3}
          value={description}
          disabled={submitting}
          maxLength={250}
          placeholder="简要介绍应用功能，将在 OIDC 授权确认页展示给用户"
          error={Boolean(errors.description)}
          onChange={(e) => {
            setDescription(e.target.value);
            if (errors.description) {
              setErrors((prev) => ({ ...prev, description: undefined }));
            }
          }}
        />
        <FieldError message={errors.description} />
      </div>

      <div className="space-y-2">
        <div className="flex items-baseline justify-between gap-2">
          <div className="space-y-0.5">
            <Label htmlFor={redirectUriId} required>
              认证回调 URL
            </Label>
            <p className="text-xs text-muted-foreground">
              支持配置多个回调地址，输入后点击添加或按 Enter 键确认。
            </p>
          </div>
          {redirectUris.length > 0 && (
            <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
              已添加 {redirectUris.length} 个
            </span>
          )}
        </div>

        <div className="flex gap-2">
          <Input
            id={redirectUriId}
            type="url"
            value={uriInput}
            disabled={submitting}
            maxLength={200}
            placeholder="https://app.example.com/oidc/callback"
            className="font-mono text-xs"
            error={Boolean(uriInputError || errors.redirect_uris)}
            onKeyDown={handleUriKeyDown}
            onChange={(e) => {
              setUriInput(e.target.value);
              if (uriInputError) setUriInputError(undefined);
            }}
          />
          <Button
            type="button"
            variant="outline"
            disabled={submitting}
            onClick={handleAddUri}
            className="shrink-0"
          >
            <Plus className="h-4 w-4" strokeWidth={1.75} />
            添加
          </Button>
        </div>

        <FieldError message={uriInputError || errors.redirect_uris} />

        {redirectUris.length > 0 && (
          <ul
            className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-muted/30"
            aria-label="已添加的认证回调 URL"
          >
            <AnimatePresence initial={false}>
              {redirectUris.map((uri) => (
                <motion.li
                  key={uri}
                  initial={{ opacity: 0, scale: 0.98, y: -2 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
                  className="flex items-center justify-between gap-2.5 px-3 py-2 transition-colors hover:bg-muted/60"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <Link2
                      className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <code className="min-w-0 truncate font-mono text-xs text-foreground">
                      {uri}
                    </code>
                  </div>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleRemoveUri(uri)}
                    aria-label={`移除回调地址 ${uri}`}
                    className="pressable inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:pointer-events-none disabled:opacity-50"
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </div>

      <div className="flex justify-end border-t border-border/70 pt-4">
        <Button type="submit" loading={submitting} className="w-full sm:w-auto">
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
