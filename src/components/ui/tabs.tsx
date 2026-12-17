import { Link, useLocation } from 'react-router-dom';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';

export interface TabItem {
  id: string;
  label: string;
  to?: string;
  icon?: React.ReactNode;
  badge?: string | number;
}

const TAB_SPRING = {
  type: 'spring' as const,
  duration: 0.32,
  bounce: 0.14,
};

function isRouteActive(pathname: string, to?: string): boolean {
  if (!to) return false;
  const targetPath = to.split('?')[0].replace(/\/+$/, '') || '/';
  const currentPath = pathname.replace(/\/+$/, '') || '/';
  if (currentPath === targetPath) return true;
  if (targetPath !== '/' && currentPath.startsWith(`${targetPath}/`)) {
    return true;
  }
  return false;
}

interface RouteTabsProps {
  items: TabItem[];
  layoutId: string;
  className?: string;
}

export function RouteTabs({ items, layoutId, className }: RouteTabsProps) {
  const { pathname } = useLocation();

  return (
    <nav
      aria-label="视图切换"
      className={cn(
        'inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-border/70 bg-muted/80 p-1',
        className
      )}
    >
      {items.map((item) => {
        const active = isRouteActive(pathname, item.to);
        return (
          <Link
            key={item.id}
            to={item.to ?? '#'}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'relative flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-medium whitespace-nowrap transition-[color] duration-150',
              active
                ? 'text-foreground'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={TAB_SPRING}
                className="absolute inset-0 rounded-lg border border-border/70 bg-card shadow-xs"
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
                      ? 'bg-accent text-accent-foreground'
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
  className?: string;
}

export function SegmentedTabs({
  items,
  value,
  onChange,
  layoutId,
  className,
}: SegmentedTabsProps) {
  return (
    <div
      role="tablist"
      className={cn(
        'inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-border/70 bg-muted/80 p-1',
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
              'relative flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-medium whitespace-nowrap transition-[color] duration-150',
              active
                ? 'text-foreground'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={TAB_SPRING}
                className="absolute inset-0 rounded-lg border border-border/70 bg-card shadow-xs"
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
                      ? 'bg-accent text-accent-foreground'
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
