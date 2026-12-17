import { cn } from '@/lib/utils';

export interface BrandMarkProps {
  showText?: boolean;
  size?: 'sm' | 'md';
  inverted?: boolean;
  className?: string;
}

export function BrandMark({
  showText = true,
  size = 'md',
  inverted = false,
  className,
}: BrandMarkProps) {
  const isSmall = size === 'sm';

  return (
    <span
      className={cn(
        'inline-flex items-center gap-2.5 select-none',
        className
      )}
    >
      <span
        className={cn(
          'inline-flex shrink-0 items-center justify-center rounded-lg shadow-xs',
          inverted
            ? 'bg-zinc-50 text-zinc-950 ring-1 ring-white/15'
            : 'bg-foreground text-background ring-1 ring-foreground/10',
          isSmall ? 'h-7 w-7' : 'h-8 w-8'
        )}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={cn(isSmall ? 'h-4 w-4' : 'h-[18px] w-[18px]')}
        >
          <path
            d="M12 2.75L4.75 5.85V11.65C4.75 16.3 7.82 20.55 12 21.85C16.18 20.55 19.25 16.3 19.25 11.65V5.85L12 2.75Z"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <circle
            cx="12"
            cy="10.2"
            r="2.1"
            fill="currentColor"
          />
          <path
            d="M12 12V15.75"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </span>
      {showText && (
        <span
          className={cn(
            'font-semibold tracking-[-0.03em]',
            inverted ? 'text-zinc-50' : 'text-foreground',
            isSmall ? 'text-sm' : 'text-[15px]'
          )}
        >
          PrimeSSO
        </span>
      )}
    </span>
  );
}
