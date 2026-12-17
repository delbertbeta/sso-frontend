import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

export interface CopyButtonProps {
  value: string;
  label?: string;
  size?: 'sm' | 'md' | 'icon';
  className?: string;
}

const sizeClasses = {
  sm: 'h-7 px-2.5 text-xs gap-1.5 rounded-md',
  md: 'h-8 px-3 text-xs gap-1.5 rounded-lg',
  icon: 'h-7 w-7 p-0 rounded-md',
} as const;

async function copyText(text: string): Promise<boolean> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function CopyButton({
  value,
  label,
  size = 'icon',
  className,
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopy = useCallback(
    async (e: React.MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      const ok = await copyText(value);
      if (!ok) {
        toast.error('复制失败，请手动复制');
        return;
      }
      setCopied(true);
      toast.success('已复制到剪贴板');
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        setCopied(false);
        timerRef.current = null;
      }, 1600);
    },
    [value]
  );

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={label ? `复制${label}` : '复制'}
      title={copied ? '已复制' : label || '复制'}
      className={cn(
        'pressable inline-flex shrink-0 cursor-pointer items-center justify-center border border-border bg-card font-medium text-muted-foreground hover:bg-secondary hover:text-foreground',
        copied && 'border-success/30 bg-success-soft text-success hover:bg-success-soft hover:text-success',
        sizeClasses[size],
        className
      )}
    >
      <span className="relative inline-flex h-3.5 w-3.5 items-center justify-center">
        <Copy
          className={cn(
            'absolute h-3.5 w-3.5 transition-[opacity,transform] duration-150 ease-out',
            copied ? 'scale-90 opacity-0' : 'scale-100 opacity-100'
          )}
          strokeWidth={1.75}
          aria-hidden="true"
        />
        <Check
          className={cn(
            'absolute h-3.5 w-3.5 transition-[opacity,transform] duration-150 ease-out',
            copied ? 'scale-100 opacity-100' : 'scale-90 opacity-0'
          )}
          strokeWidth={2}
          aria-hidden="true"
        />
      </span>
      {label && <span>{copied ? '已复制' : label}</span>}
    </button>
  );
}
