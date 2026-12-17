import { cn } from '@/lib/utils';

export interface BrandMarkProps {
  showText?: boolean;
  size?: 'sm' | 'md';
  className?: string;
}

export function BrandMark({
  showText = true,
  size = 'md',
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
          'inline-flex shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs ring-1 ring-primary/20',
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
            d="M12 2.75L4.5 5.85V11.6C4.5 16.35 7.68 20.68 12 22C16.32 20.68 19.5 16.35 19.5 11.6V5.85L12 2.75Z"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <circle
            cx="12"
            cy="10.25"
            r="2.15"
            stroke="currentColor"
            strokeWidth="1.85"
          />
          <path
            d="M12 12.4V16"
            stroke="currentColor"
            strokeWidth="1.85"
            strokeLinecap="round"
          />
        </svg>
      </span>
      {showText && (
        <span
          className={cn(
            'font-semibold tracking-tight text-foreground',
            isSmall ? 'text-sm' : 'text-[15px]'
          )}
        >
          PrimeSSO
        </span>
      )}
    </span>
  );
}
