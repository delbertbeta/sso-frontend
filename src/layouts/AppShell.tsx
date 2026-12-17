import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Blocks,
  ChevronRight,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import { BrandMark } from '@/components/ui/brand-mark';
import { UserAvatar } from '@/components/ui/avatar';
import { AnimatedThemeToggler } from '@/components/magicui/animated-theme-toggler';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

interface NavItem {
  id: string;
  label: string;
  to: string;
  icon: typeof LayoutDashboard;
  isActive: (pathname: string) => boolean;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'overview',
    label: '总览',
    to: '/',
    icon: LayoutDashboard,
    isActive: (pathname) => pathname === '/',
  },
  {
    id: 'account',
    label: '账户与安全',
    to: '/account/profile',
    icon: ShieldCheck,
    isActive: (pathname) => pathname.startsWith('/account'),
  },
  {
    id: 'developer',
    label: '开发者中心',
    to: '/developer',
    icon: Blocks,
    isActive: (pathname) => pathname.startsWith('/developer'),
  },
];

interface BreadcrumbSegment {
  label: string;
  to?: string;
}

function getBreadcrumbs(pathname: string): BreadcrumbSegment[] {
  if (pathname === '/') {
    return [{ label: '总览' }];
  }
  if (pathname.startsWith('/account')) {
    const parent: BreadcrumbSegment = {
      label: '账户与安全',
      to: '/account/profile',
    };
    if (pathname.startsWith('/account/password')) {
      return [parent, { label: '登录密码' }];
    }
    if (pathname.startsWith('/account/mfa')) {
      return [parent, { label: '两步验证与 Passkey' }];
    }
    if (pathname.startsWith('/account/grants')) {
      return [parent, { label: '已授权应用' }];
    }
    if (pathname.startsWith('/account/activity')) {
      return [parent, { label: '登录日志' }];
    }
    return [parent, { label: '个人资料' }];
  }
  if (pathname.startsWith('/developer/keys')) {
    return [
      { label: '开发者中心', to: '/developer' },
      { label: 'API 密钥' },
    ];
  }
  if (pathname.startsWith('/developer/apps/')) {
    const parent: BreadcrumbSegment = {
      label: '开发者中心',
      to: '/developer',
    };
    if (pathname.endsWith('/secrets')) {
      return [parent, { label: '密钥与集成' }];
    }
    if (pathname.endsWith('/general')) {
      return [parent, { label: '基础配置' }];
    }
    return [parent, { label: '应用详情' }];
  }
  if (pathname.startsWith('/developer')) {
    return [{ label: '开发者中心' }];
  }
  return [{ label: '工作台' }];
}

function AppShellSkeleton() {
  return (
    <div className="flex min-h-dvh bg-sidebar text-foreground lg:h-dvh lg:overflow-hidden">
      <aside className="hidden w-60 shrink-0 bg-sidebar lg:flex lg:h-full lg:flex-col">
        <div className="flex h-14 items-center px-4">
          <Skeleton className="h-6 w-28" />
        </div>
        <div className="space-y-1.5 px-3 pt-2">
          <Skeleton className="mb-2 h-3 w-10" />
          <Skeleton className="h-9 w-full rounded-lg" />
          <Skeleton className="h-9 w-full rounded-lg" />
          <Skeleton className="h-9 w-full rounded-lg" />
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col bg-background lg:my-2 lg:mr-2 lg:h-[calc(100dvh-1rem)] lg:overflow-hidden lg:rounded-2xl lg:border lg:border-border lg:shadow-xs">
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-border bg-background/80 px-4 sm:px-6 lg:px-8">
          <Skeleton className="h-5 w-36" />
          <div className="flex items-center gap-2.5">
            <Skeleton className="h-8 w-8 rounded-lg" />
            <Skeleton className="h-8 w-8 rounded-full" />
          </div>
        </header>
        <div className="flex flex-1 flex-col lg:min-h-0 lg:overflow-y-auto">
          <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-4 rounded-2xl border border-border bg-card p-6">
                <div className="flex items-center gap-4">
                  <Skeleton className="h-12 w-12 rounded-full" />
                  <div className="space-y-2">
                    <Skeleton className="h-6 w-44" />
                    <Skeleton className="h-4 w-64" />
                  </div>
                </div>
                <Skeleton className="hidden h-16 w-16 rounded-full sm:block" />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Skeleton className="h-36 rounded-xl" />
                <Skeleton className="h-36 rounded-xl" />
                <Skeleton className="h-36 rounded-xl" />
              </div>
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
                <Skeleton className="h-56 rounded-xl lg:col-span-3" />
                <Skeleton className="h-56 rounded-xl lg:col-span-2" />
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}

export function AppShell() {
  const { user, loading, initialized, refreshUser, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    setMobileOpen(false);
    scrollContainerRef.current?.scrollTo({ top: 0 });
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const breadcrumbs = useMemo(
    () => getBreadcrumbs(location.pathname),
    [location.pathname]
  );

  if (!initialized || (!user && loading)) {
    return <AppShellSkeleton />;
  }

  const displayName = user?.nickname || user?.username || '账户';
  const currentYear = new Date().getFullYear();

  return (
    <div className="flex min-h-dvh bg-sidebar text-foreground lg:h-dvh lg:overflow-hidden">
      {/* Desktop collapsible inset sidebar */}
      <aside
        className={cn(
          'hidden h-full shrink-0 flex-col bg-sidebar transition-[width] duration-200 ease-[var(--ease-out)] lg:flex',
          collapsed ? 'w-16' : 'w-60'
        )}
      >
        <div
          className={cn(
            'flex h-14 shrink-0 items-center pt-1',
            collapsed ? 'justify-center px-2' : 'justify-between px-4'
          )}
        >
          <Link
            to="/"
            className="flex min-w-0 items-center rounded-md focus-visible:outline-none"
            aria-label="PrimeSSO 首页"
          >
            <BrandMark showText={!collapsed} size="sm" />
          </Link>
          {!collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label="收起侧边栏"
              title="收起侧边栏"
              className="pressable inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-background/80 hover:text-foreground dark:hover:bg-zinc-800/70"
            >
              <PanelLeftClose className="h-4 w-4" strokeWidth={1.75} />
            </button>
          )}
        </div>

        <nav
          aria-label="主导航"
          className="flex-1 overflow-y-auto px-2.5 py-2"
        >
          {!collapsed && (
            <p className="px-2.5 pb-1.5 text-[11px] font-medium tracking-wider text-muted-foreground/80 select-none">
              导航
            </p>
          )}
          <div className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const active = item.isActive(location.pathname);
              const Icon = item.icon;
              const linkEl = (
                <Link
                  key={item.id}
                  to={item.to}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'pressable relative flex h-9 items-center rounded-lg text-sm font-medium',
                    collapsed ? 'justify-center px-0' : 'gap-2.5 px-3',
                    active
                      ? 'text-foreground'
                      : 'text-muted-foreground hover:bg-background/60 hover:text-foreground dark:hover:bg-zinc-800/40'
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="sidebar-active"
                      aria-hidden="true"
                      transition={{
                        type: 'spring',
                        duration: reduceMotion ? 0.01 : 0.32,
                        bounce: 0.14,
                      }}
                      className="absolute inset-0 rounded-lg border border-border/60 bg-background shadow-xs dark:bg-zinc-800/80"
                    />
                  )}
                  <Icon
                    className={cn(
                      'relative z-10 h-4 w-4 shrink-0',
                      active ? 'text-foreground' : 'text-muted-foreground'
                    )}
                    strokeWidth={1.85}
                  />
                  {!collapsed && (
                    <span className="relative z-10 truncate">{item.label}</span>
                  )}
                </Link>
              );

              if (collapsed) {
                return (
                  <Tooltip key={item.id}>
                    <TooltipTrigger asChild>{linkEl}</TooltipTrigger>
                    <TooltipContent side="right">{item.label}</TooltipContent>
                  </Tooltip>
                );
              }
              return linkEl;
            })}
          </div>
        </nav>

        {collapsed ? (
          <div className="flex shrink-0 flex-col items-center gap-2 p-2.5">
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => setCollapsed(false)}
                  aria-label="展开侧边栏"
                  className="pressable inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground hover:bg-background/80 hover:text-foreground dark:hover:bg-zinc-800/70"
                >
                  <PanelLeftOpen className="h-4 w-4" strokeWidth={1.75} />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right">展开侧边栏</TooltipContent>
            </Tooltip>
          </div>
        ) : (
          <div className="shrink-0 p-2.5">
            <Link
              to="/account/profile"
              className="group flex items-center gap-2.5 rounded-xl border border-border/60 bg-background/80 p-2.5 shadow-xs transition-colors hover:bg-background dark:bg-zinc-900/60 dark:hover:bg-zinc-900"
            >
              <UserAvatar
                src={user?.face_url}
                name={displayName}
                size="sm"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-foreground">
                  {displayName}
                </p>
                <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <span
                    aria-hidden="true"
                    className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500"
                  />
                  <span className="truncate">PrimeSSO · 已受保护</span>
                </div>
              </div>
            </Link>
          </div>
        )}
      </aside>

      {/* Mobile slide-over drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div
            className="fixed inset-0 z-50 lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="导航菜单"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduceMotion ? 0.01 : 0.2 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-black/40 backdrop-blur-[2px]"
            />
            <motion.aside
              initial={reduceMotion ? { opacity: 0 } : { x: '-100%' }}
              animate={reduceMotion ? { opacity: 1 } : { x: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { x: '-100%' }}
              transition={{
                duration: reduceMotion ? 0.01 : 0.26,
                ease: [0.32, 0.72, 0, 1],
              }}
              className="fixed inset-y-0 left-0 z-10 flex w-64 flex-col border-r border-border bg-sidebar shadow-xl"
            >
              <div className="flex h-14 items-center justify-between border-b border-border/70 px-4">
                <Link
                  to="/"
                  onClick={() => setMobileOpen(false)}
                  aria-label="PrimeSSO 首页"
                >
                  <BrandMark showText size="sm" />
                </Link>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="关闭导航菜单"
                  className="pressable inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground hover:bg-background/80 hover:text-foreground dark:hover:bg-zinc-800/70"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <nav aria-label="移动端主导航" className="flex-1 p-3">
                <p className="px-2.5 pb-1.5 text-[11px] font-medium tracking-wider text-muted-foreground/80">
                  导航
                </p>
                <div className="space-y-1">
                  {NAV_ITEMS.map((item) => {
                    const active = item.isActive(location.pathname);
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.id}
                        to={item.to}
                        onClick={() => setMobileOpen(false)}
                        aria-current={active ? 'page' : undefined}
                        className={cn(
                          'pressable relative flex h-10 items-center gap-2.5 rounded-lg px-3 text-sm font-medium',
                          active
                            ? 'border border-border/60 bg-background text-foreground shadow-xs dark:bg-zinc-800/80'
                            : 'text-muted-foreground hover:bg-background/60 hover:text-foreground dark:hover:bg-zinc-800/40'
                        )}
                      >
                        <Icon className="h-4 w-4 shrink-0" strokeWidth={1.85} />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              </nav>
              <div className="border-t border-border/70 p-3">
                <div className="flex items-center gap-2 px-1 text-xs text-muted-foreground">
                  <span
                    aria-hidden="true"
                    className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500"
                  />
                  <span>PrimeSSO · 已受保护</span>
                </div>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Elevated Inset Main Panel — stays an intact floating card with internal scroll on desktop */}
      <div className="flex min-w-0 flex-1 flex-col bg-background lg:my-2 lg:mr-2 lg:h-[calc(100dvh-1rem)] lg:overflow-hidden lg:rounded-2xl lg:border lg:border-border lg:shadow-xs">
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-border bg-background/85 px-4 backdrop-blur-md sm:px-6 lg:static lg:bg-background lg:px-8 lg:backdrop-blur-none">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="打开导航菜单"
              className="pressable inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border bg-card text-muted-foreground shadow-xs hover:bg-secondary hover:text-foreground lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>

            <nav
              aria-label="面包屑"
              className="flex min-w-0 items-center gap-1.5 text-sm"
            >
              <Link
                to="/"
                className="hidden shrink-0 text-muted-foreground transition-colors hover:text-foreground sm:inline"
              >
                PrimeSSO
              </Link>
              <span
                aria-hidden="true"
                className="hidden shrink-0 text-muted-foreground/40 select-none sm:inline"
              >
                /
              </span>
              {breadcrumbs.map((seg, idx) => {
                const isLast = idx === breadcrumbs.length - 1;
                return (
                  <div
                    key={`${seg.label}-${idx}`}
                    className="flex min-w-0 items-center gap-1.5"
                  >
                    {idx > 0 && (
                      <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/50" />
                    )}
                    {isLast || !seg.to ? (
                      <span className="truncate font-medium text-foreground">
                        {seg.label}
                      </span>
                    ) : (
                      <Link
                        to={seg.to}
                        className="truncate text-muted-foreground transition-colors hover:text-foreground"
                      >
                        {seg.label}
                      </Link>
                    )}
                  </div>
                );
              })}
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <AnimatedThemeToggler />

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="账户菜单"
                  className="pressable inline-flex cursor-pointer items-center gap-2 rounded-full border border-transparent py-0.5 pl-0.5 pr-1.5 text-left hover:border-border hover:bg-secondary/60"
                >
                  <UserAvatar
                    src={user?.face_url}
                    name={displayName}
                    size="sm"
                  />
                  <span className="hidden max-w-28 truncate text-sm font-medium text-foreground sm:inline">
                    {displayName}
                  </span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-0.5">
                    <p className="truncate text-sm font-medium text-foreground">
                      {displayName}
                    </p>
                    {user?.username && (
                      <p className="truncate font-mono text-xs text-muted-foreground">
                        @{user.username}
                      </p>
                    )}
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={() => navigate('/account/profile')}
                >
                  <User className="h-4 w-4" />
                  <span>个人资料</span>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => navigate('/account/mfa')}>
                  <ShieldCheck className="h-4 w-4" />
                  <span>安全设置</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  destructive
                  onSelect={() => {
                    void logout();
                  }}
                >
                  <LogOut className="h-4 w-4" />
                  <span>退出登录</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <div
          ref={scrollContainerRef}
          className="flex flex-1 flex-col lg:min-h-0 lg:overflow-y-auto"
        >
          <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
            <Outlet />
          </main>

          <footer className="border-t border-border/60 py-5 text-center text-xs text-muted-foreground">
            © 2022–{currentYear} Delbert · PrimeSSO
          </footer>
        </div>
      </div>
    </div>
  );
}
