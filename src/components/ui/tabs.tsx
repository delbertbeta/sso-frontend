import { Link, useLocation } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';

export interface TabItem {
  id: string;
  label: string;
  to?: string;
  end?: boolean;
  icon?: React.ReactNode;
  badge?: string | number;
}

const TAB_SPRING = {
  type: 'spring' as const,
  duration: 0.32,
  bounce: 0.14,
};

function isRouteActive(pathname: string, to?: string, end?: boolean): boolean {
  if (!to) return false;
  const targetPath = to.split('?')[0].replace(/\/+$/, '') || '/';
  const currentPath = pathname.replace(/\/+$/, '') || '/';
  if (currentPath === targetPath) return true;
  if (!end && targetPath !== '/' && currentPath.startsWith(`${targetPath}/`)) {
    return true;
  }
  return false;
}

interface RouteTabsProps {
  items: TabItem[];
  layoutId: string;
  variant?: 'pill' | 'underline';
  className?: string;
}

export function RouteTabs({
  items,
  layoutId,
  variant = 'pill',
  className,
}: RouteTabsProps) {
  const { pathname } = useLocation();
  const reduceMotion = useReducedMotion();
  const transition = reduceMotion ? { duration: 0 } : TAB_SPRING;
  const isUnderline = variant === 'underline';

  return (
    <nav
      aria-label="视图切换"
      className={cn(
        isUnderline
          ? 'inline-flex max-w-full items-center gap-1 overflow-x-auto border-b border-border'
          : 'inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-lg bg-muted p-1',
        className
      )}
    >
      {items.map((item) => {
        const active = isRouteActive(pathname, item.to, item.end);
        return (
          <Link
            key={item.id}
            to={item.to ?? '#'}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'relative flex flex-1 items-center justify-center gap-1.5 text-sm font-medium whitespace-nowrap transition-[color] duration-150',
              isUnderline ? 'px-3 py-2' : 'rounded-md px-3 py-1.5',
              active
                ? 'text-foreground'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={transition}
                className={cn(
                  isUnderline
                    ? 'absolute inset-x-0 -bottom-px h-0.5 bg-foreground'
                    : 'absolute inset-0 rounded-md bg-background shadow-xs ring-1 ring-border/60 dark:bg-card dark:ring-white/10'
                )}
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5 [&_svg]:h-4 [&_svg]:w-4 [&_svg]:shrink-0">
              {item.icon}
              <span>{item.label}</span>
              {item.badge !== undefined && item.badge !== '' && (
                <span
                  className={cn(
                    'ml-0.5 inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] leading-none font-medium tabular-nums',
                    active
                      ? 'bg-muted text-foreground'
                      : 'bg-background/70 text-muted-foreground'
                  )}
                >
                  {item.badge}
                </span>
              )}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}

interface SegmentedTabsProps {
  items: TabItem[];
  value: string;
  onChange: (id: string) => void;
  layoutId: string;
  variant?: 'pill' | 'underline';
  className?: string;
}

export function SegmentedTabs({
  items,
  value,
  onChange,
  layoutId,
  variant = 'pill',
  className,
}: SegmentedTabsProps) {
  const reduceMotion = useReducedMotion();
  const transition = reduceMotion ? { duration: 0 } : TAB_SPRING;
  const isUnderline = variant === 'underline';

  return (
    <div
      role="tablist"
      className={cn(
        isUnderline
          ? 'inline-flex max-w-full items-center gap-1 overflow-x-auto border-b border-border'
          : 'inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-lg bg-muted p-1',
        className
      )}
    >
      {items.map((item) => {
        const active = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className={cn(
              'relative flex flex-1 cursor-pointer items-center justify-center gap-1.5 text-sm font-medium whitespace-nowrap transition-[color] duration-150',
              isUnderline ? 'px-3 py-2' : 'rounded-md px-3 py-1.5',
              active
                ? 'text-foreground'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={transition}
                className={cn(
                  isUnderline
                    ? 'absolute inset-x-0 -bottom-px h-0.5 bg-foreground'
                    : 'absolute inset-0 rounded-md bg-background shadow-xs ring-1 ring-border/60 dark:bg-card dark:ring-white/10'
                )}
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5 [&_svg]:h-4 [&_svg]:w-4 [&_svg]:shrink-0">
              {item.icon}
              <span>{item.label}</span>
              {item.badge !== undefined && item.badge !== '' && (
                <span
                  className={cn(
                    'ml-0.5 inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] leading-none font-medium tabular-nums',
                    active
                      ? 'bg-muted text-foreground'
                      : 'bg-background/70 text-muted-foreground'
                  )}
                >
                  {item.badge}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
