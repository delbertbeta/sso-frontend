import type { ButtonHTMLAttributes, CSSProperties } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ShimmerButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  loading?: boolean;
  shimmerColor?: string;
  className?: string;
}

export function ShimmerButton({
  loading = false,
  shimmerColor,
  disabled,
  className,
  children,
  ...props
}: ShimmerButtonProps) {
  const isDisabled = Boolean(disabled || loading);

  return (
    <button
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={cn(
        'pressable group relative inline-flex h-10 cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-lg bg-primary px-4 text-sm font-medium whitespace-nowrap text-primary-foreground shadow-[0_1px_2px_0_rgba(0,0,0,0.06),inset_0_1px_0_rgba(255,255,255,0.14)] select-none hover:bg-primary-hover disabled:pointer-events-none disabled:opacity-50 dark:shadow-xs [&_svg]:pointer-events-none [&_svg]:shrink-0',
        className
      )}
      {...props}
    >
      {!isDisabled && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
        >
          <span
            className="animate-shimmer-spin absolute inset-y-0 -left-1/3 w-1/2 opacity-70 transition-opacity duration-200 group-hover:opacity-100"
            style={
              {
                background: shimmerColor
                  ? `linear-gradient(90deg, transparent, ${shimmerColor}, transparent)`
                  : 'linear-gradient(90deg, transparent, color-mix(in srgb, var(--primary-foreground) 16%, transparent), transparent)',
              } as CSSProperties
            }
          />
        </span>
      )}
      <span className="relative z-10 inline-flex items-center justify-center gap-2">
        {loading && (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        )}
        {children}
      </span>
    </button>
  );
}
