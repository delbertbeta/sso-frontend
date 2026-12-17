import type { ComponentPropsWithoutRef, CSSProperties } from 'react';
import { cn } from '@/lib/utils';

export interface AnimatedShinyTextProps
  extends ComponentPropsWithoutRef<'span'> {
  children: React.ReactNode;
  className?: string;
  shimmerWidth?: number;
}

export function AnimatedShinyText({
  children,
  className,
  shimmerWidth = 100,
  style,
  ...props
}: AnimatedShinyTextProps) {
  return (
    <span
      style={
        {
          '--shiny-width': `${shimmerWidth}px`,
          WebkitTextFillColor: 'color-mix(in srgb, currentColor 66%, transparent)',
          backgroundImage:
            'linear-gradient(110deg, transparent 20%, currentColor 50%, transparent 80%)',
          ...style,
        } as CSSProperties
      }
      className={cn(
        'animate-shiny-text inline-flex items-center bg-clip-text bg-no-repeat [background-position:0_0] [background-size:var(--shiny-width)_100%] text-foreground',
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
