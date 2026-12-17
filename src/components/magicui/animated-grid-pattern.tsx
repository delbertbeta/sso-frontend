import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
} from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';

export interface AnimatedGridPatternProps
  extends ComponentPropsWithoutRef<'svg'> {
  width?: number;
  height?: number;
  x?: number;
  y?: number;
  strokeDasharray?: string | number;
  numSquares?: number;
  className?: string;
  maxOpacity?: number;
  duration?: number;
  repeatDelay?: number;
}

interface SquareItem {
  id: number;
  pos: [number, number];
}

export function AnimatedGridPattern({
  width = 40,
  height = 40,
  x = -1,
  y = -1,
  strokeDasharray = 0,
  numSquares = 32,
  className,
  maxOpacity = 0.16,
  duration = 4,
  repeatDelay = 0.5,
  ...props
}: AnimatedGridPatternProps) {
  const id = useId();
  const reduceMotion = useReducedMotion();
  const containerRef = useRef<SVGSVGElement | null>(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [squares, setSquares] = useState<SquareItem[]>([]);

  const getPos = useCallback(
    (dims: { width: number; height: number }): [number, number] => [
      Math.floor((Math.random() * dims.width) / width),
      Math.floor((Math.random() * dims.height) / height),
    ],
    [width, height]
  );

  const generateSquares = useCallback(
    (count: number, dims: { width: number; height: number }): SquareItem[] =>
      Array.from({ length: count }, (_, i) => ({
        id: i,
        pos: getPos(dims),
      })),
    [getPos]
  );

  const updateSquarePosition = useCallback(
    (squareId: number) => {
      setSquares((current) =>
        current.map((sq) =>
          sq.id === squareId ? { ...sq, pos: getPos(dimensions) } : sq
        )
      );
    },
    [dimensions, getPos]
  );

  useEffect(() => {
    if (dimensions.width && dimensions.height) {
      setSquares(generateSquares(numSquares, dimensions));
    }
  }, [dimensions, numSquares, generateSquares]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setDimensions({
          width: entry.contentRect.width,
          height: entry.contentRect.height,
        });
      }
    });

    resizeObserver.observe(el);

    return () => {
      resizeObserver.disconnect();
    };
  }, []);

  return (
    <svg
      ref={containerRef}
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute inset-0 h-full w-full fill-foreground/10 stroke-foreground/10',
        className
      )}
      {...props}
    >
      <defs>
        <pattern
          id={id}
          width={width}
          height={height}
          patternUnits="userSpaceOnUse"
          x={x}
          y={y}
        >
          <path
            d={`M.5 ${height}V.5H${width}`}
            fill="none"
            strokeDasharray={strokeDasharray}
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
      {!reduceMotion && (
        <svg x={x} y={y} className="overflow-visible">
          {squares.map(({ pos: [col, row], id: squareId }, index) => (
            <motion.rect
              key={`${squareId}-${col}-${row}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: maxOpacity }}
              transition={{
                duration,
                repeat: 1,
                delay: (index % 12) * 0.25,
                repeatDelay,
                repeatType: 'reverse',
                ease: 'easeOut',
              }}
              onAnimationComplete={() => updateSquarePosition(squareId)}
              width={width - 1}
              height={height - 1}
              x={col * width + 1}
              y={row * height + 1}
              fill="currentColor"
              strokeWidth="0"
            />
          ))}
        </svg>
      )}
    </svg>
  );
}
