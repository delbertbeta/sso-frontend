import type { ComponentPropsWithoutRef, CSSProperties } from 'react';
import { useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';

export interface ShineBorderProps extends ComponentPropsWithoutRef<'div'> {
  borderWidth?: number;
  duration?: number;
  shineColor?: string | string[];
  className?: string;
}

export function ShineBorder({
  borderWidth = 1,
  duration = 12,
  shineColor = ['#a1a1aa', '#52525b', '#e4e4e7'],
  className,
  style,
  ...props
}: ShineBorderProps) {
  const reduceMotion = useReducedMotion();
  if (reduceMotion) return null;

  const colorStops = Array.isArray(shineColor)
    ? shineColor.join(',')
    : shineColor;

  return (
    <div
      aria-hidden="true"
      style={
        {
          '--duration': `${duration}s`,
          backgroundImage: `radial-gradient(transparent, transparent, ${colorStops}, transparent, transparent)`,
          backgroundSize: '300% 300%',
          padding: `${borderWidth}px`,
          mask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
          WebkitMask:
            'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
          WebkitMaskComposite: 'xor',
          maskComposite: 'exclude',
          ...style,
        } as CSSProperties
      }
      className={cn(
        'animate-shine pointer-events-none absolute inset-0 size-full rounded-[inherit] will-change-[background-position]',
        className
      )}
      {...props}
    />
  );
}
