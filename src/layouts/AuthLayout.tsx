import { Outlet, useLocation } from 'react-router-dom';
import { DotPattern } from '@/components/magicui/dot-pattern';
import { BorderBeam } from '@/components/magicui/border-beam';
import { BlurFade } from '@/components/magicui/blur-fade';
import { AnimatedThemeToggler } from '@/components/magicui/animated-theme-toggler';
import { BrandMark } from '@/components/ui/brand-mark';
import { RouteTabs } from '@/components/ui/tabs';

export function AuthLayout() {
  const location = useLocation();
  const year = new Date().getFullYear();

  const authTabs = [
    { id: 'login', label: '登录', to: `/auth/login${location.search}` },
    { id: 'register', label: '注册', to: `/auth/register${location.search}` },
  ];

  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-clip bg-background text-foreground">
      <DotPattern
        width={22}
        height={22}
        cr={1}
        className="[mask-image:radial-gradient(640px_circle_at_center,white,transparent)]"
      />

      <header className="relative z-10 flex items-center justify-between px-5 py-4 sm:px-8 sm:py-5">
        <BrandMark />
        <AnimatedThemeToggler />
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-6">
        <BlurFade className="w-full max-w-[420px]">
          <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_12px_32px_-12px_rgba(0,0,0,0.08)] sm:p-7 dark:shadow-[0_1px_2px_rgba(0,0,0,0.35),0_18px_42px_-12px_rgba(0,0,0,0.5)]">
            <BorderBeam duration={10} size={80} />

            <RouteTabs
              items={authTabs}
              layoutId="auth-route-tabs"
              className="mb-6 flex w-full"
            />

            <Outlet />
          </div>
        </BlurFade>
      </main>

      <footer className="relative z-10 py-5 text-center text-xs text-muted-foreground">
        © 2022–{year} Delbert · PrimeSSO
      </footer>
    </div>
  );
}
