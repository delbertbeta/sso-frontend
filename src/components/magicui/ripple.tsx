import type { ComponentPropsWithoutRef, CSSProperties } from 'react';
import { cn } from '@/lib/utils';

export interface RippleProps extends ComponentPropsWithoutRef<'div'> {
  mainCircleSize?: number;
  mainCircleOpacity?: number;
  numCircles?: number;
  className?: string;
}

export function Ripple({
  mainCircleSize = 180,
  mainCircleOpacity = 0.22,
  numCircles = 6,
  className,
  ...props
}: RippleProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute inset-0 overflow-hidden select-none [mask-image:radial-gradient(closest-side,white_60%,transparent)]',
        className
      )}
      {...props}
    >
      {Array.from({ length: numCircles }, (_, i) => {
        const size = mainCircleSize + i * 44;
        const opacity = Math.max(
          0.03,
          mainCircleOpacity - i * (mainCircleOpacity / numCircles)
        );
        const borderStyle = i === numCircles - 1 ? 'dashed' : 'solid';

        return (
          <div
            key={i}
            className="animate-ripple absolute top-1/2 left-1/2 rounded-full border border-foreground/20 bg-foreground/[0.03]"
            style={
              {
                '--i': i,
                width: `${size}px`,
                height: `${size}px`,
                opacity,
                borderStyle,
                transform: 'translate(-50%, -50%) scale(1)',
              } as CSSProperties
            }
          />
        );
      })}
    </div>
  );
}
