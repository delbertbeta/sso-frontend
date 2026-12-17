import { useEffect, useRef, useState } from 'react';
import { Blocks, Camera } from 'lucide-react';
import { getInitials } from '$utils/avatar';
import { cn } from '@/lib/utils';

const sizeClasses = {
  sm: 'h-7 w-7 text-[11px]',
  md: 'h-9 w-9 text-xs',
  lg: 'h-12 w-12 text-sm',
  xl: 'h-16 w-16 text-base',
} as const;

export interface UserAvatarProps {
  src?: string;
  name?: string;
  size?: keyof typeof sizeClasses;
  className?: string;
}

export function UserAvatar({
  src,
  name,
  size = 'md',
  className,
}: UserAvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(src) && failedSrc !== src;

  return (
    <div
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-accent font-semibold text-accent-foreground select-none',
        sizeClasses[size],
        className
      )}
    >
      {showImage ? (
        <img
          src={src}
          alt={name || '头像'}
          onError={() => setFailedSrc(src ?? null)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span aria-hidden="true">{getInitials(name)}</span>
      )}
    </div>
  );
}

const IMAGE_ACCEPT =
  'image/gif,image/bmp,image/jpg,image/jpeg,image/png,image/webp';

export interface ImageUploadAvatarProps {
  src?: string;
  name?: string;
  editable?: boolean;
  onFileSelect?: (file: File | null) => void;
  fallbackType?: 'user' | 'app';
  className?: string;
}

export function ImageUploadAvatar({
  src,
  name,
  editable = false,
  onFileSelect,
  fallbackType = 'user',
  className,
}: ImageUploadAvatarProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  useEffect(() => {
    if (!editable) {
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    }
  }, [editable]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const displaySrc = previewUrl || src;
  const showImage = Boolean(displaySrc) && failedSrc !== displaySrc;
  const isApp = fallbackType === 'app';

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    if (!file) return;

    const nextUrl = URL.createObjectURL(file);
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return nextUrl;
    });
    setFailedSrc(null);
    onFileSelect?.(file);
  };

  const shapeClass = isApp ? 'rounded-2xl' : 'rounded-full';

  const avatarContent = (
    <>
      {showImage ? (
        <img
          src={displaySrc}
          alt={name || (isApp ? '应用图标' : '用户头像')}
          onError={() => setFailedSrc(displaySrc ?? null)}
          className="h-full w-full object-cover"
        />
      ) : isApp && !name?.trim() ? (
        <Blocks className="h-6 w-6 text-accent-foreground/80" strokeWidth={1.75} />
      ) : (
        <span className="text-lg font-semibold" aria-hidden="true">
          {getInitials(name)}
        </span>
      )}
    </>
  );

  if (!editable) {
    return (
      <div
        className={cn(
          'relative inline-flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden border border-border bg-accent text-accent-foreground select-none',
          shapeClass,
          className
        )}
      >
        {avatarContent}
      </div>
    );
  }

  return (
    <div
      className={cn('relative inline-flex h-16 w-16 shrink-0', className)}
    >
      <input
        ref={inputRef}
        type="file"
        accept={IMAGE_ACCEPT}
        onChange={handleFileChange}
        className="hidden"
        aria-label={isApp ? '上传应用图标' : '上传头像'}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        aria-label={isApp ? '点击上传应用图标' : '点击更换头像'}
        className={cn(
          'pressable group relative inline-flex h-full w-full cursor-pointer items-center justify-center overflow-hidden border border-border bg-accent text-accent-foreground select-none',
          shapeClass
        )}
      >
        {avatarContent}
        <span className="absolute inset-0 flex items-center justify-center bg-black/45 text-white opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100">
          <Camera className="h-5 w-5" strokeWidth={1.75} />
        </span>
      </button>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-0.5 -bottom-0.5 inline-flex h-6 w-6 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-xs"
      >
        <Camera className="h-3 w-3" strokeWidth={2} />
      </span>
    </div>
  );
}
