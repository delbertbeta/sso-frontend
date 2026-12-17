import { useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import {
  Fingerprint,
  Globe,
  KeyRound,
  LayoutGrid,
  ShieldCheck,
  Terminal,
} from 'lucide-react';

import { AnimatedBeam } from '@/components/magicui/animated-beam';
import { AnimatedGridPattern } from '@/components/magicui/animated-grid-pattern';
import { AnimatedThemeToggler } from '@/components/magicui/animated-theme-toggler';
import { BlurFade } from '@/components/magicui/blur-fade';
import { BrandMark } from '@/components/ui/brand-mark';
import { RouteTabs } from '@/components/ui/tabs';

export function AuthLayout() {
  const location = useLocation();
  const year = new Date().getFullYear();

  const hubContainerRef = useRef<HTMLDivElement>(null);
  const webAppRef = useRef<HTMLDivElement>(null);
  const adminRef = useRef<HTMLDivElement>(null);
  const openApiRef = useRef<HTMLDivElement>(null);
  const hubRef = useRef<HTMLDivElement>(null);
  const passkeyRef = useRef<HTMLDivElement>(null);
  const totpRef = useRef<HTMLDivElement>(null);

  const authTabs = [
    { id: 'login', label: '登录', to: `/auth/login${location.search}` },
    { id: 'register', label: '注册', to: `/auth/register${location.search}` },
  ];

  return (
    <div className="min-h-dvh bg-background text-foreground lg:grid lg:grid-cols-12">
      {/* Left Showcase Panel (Desktop) — Visual-first, zero text clutter */}
      <aside className="relative hidden overflow-hidden border-r border-border bg-zinc-950 text-zinc-50 lg:col-span-6 lg:flex xl:col-span-7">
        <div className="dark relative flex h-full w-full flex-col justify-between p-10 xl:p-12">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_50%_at_50%_45%,rgba(255,255,255,0.06),transparent_70%)]"
          />
          <AnimatedGridPattern
            numSquares={24}
            maxOpacity={0.12}
            duration={4.2}
            className="fill-zinc-400/20 stroke-zinc-400/15 [mask-image:radial-gradient(560px_circle_at_center,white,transparent)]"
          />

          {/* Top Brand */}
          <div className="relative z-10 flex items-center">
            <BrandMark />
          </div>

          {/* Centerpiece: Self-explanatory Identity Hub */}
          <div className="relative z-10 mx-auto my-auto w-full max-w-[560px]">
            <div
              ref={hubContainerRef}
              className="relative px-4 py-10 sm:px-6"
            >
              <div className="relative z-10 grid grid-cols-[1fr_auto_1fr] items-center gap-8">
                {/* Left Nodes: Applications */}
                <div className="flex flex-col items-end gap-7">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-medium text-zinc-400">
                      Web
                    </span>
                    <div
                      ref={webAppRef}
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/12 bg-zinc-900/90 text-zinc-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                    >
                      <Globe className="h-[18px] w-[18px]" strokeWidth={1.75} />
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-xs font-medium text-zinc-400">
                      Console
                    </span>
                    <div
                      ref={adminRef}
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/12 bg-zinc-900/90 text-zinc-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                    >
                      <LayoutGrid
                        className="h-[18px] w-[18px]"
                        strokeWidth={1.75}
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-xs font-medium text-zinc-400">
                      OIDC
                    </span>
                    <div
                      ref={openApiRef}
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/12 bg-zinc-900/90 text-zinc-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                    >
                      <Terminal
                        className="h-[18px] w-[18px]"
                        strokeWidth={1.75}
                      />
                    </div>
                  </div>
                </div>

                {/* Center Hub: PrimeSSO */}
                <div className="flex flex-col items-center gap-3">
                  <div
                    ref={hubRef}
                    className="flex h-20 w-20 items-center justify-center rounded-3xl border border-white/20 bg-zinc-900 text-white ring-8 ring-white/[0.03] shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_0_48px_-10px_rgba(255,255,255,0.22)]"
                  >
                    <ShieldCheck className="h-8 w-8" strokeWidth={1.75} />
                  </div>
                  <span className="font-mono text-xs font-medium tracking-tight text-zinc-300">
                    PrimeSSO
                  </span>
                </div>

                {/* Right Nodes: Credentials */}
                <div className="flex flex-col items-start gap-11">
                  <div className="flex items-center gap-3">
                    <div
                      ref={passkeyRef}
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-emerald-400/25 bg-zinc-900/90 text-emerald-300 shadow-[inset_0_1px_0_rgba(52,211,153,0.14)]"
                    >
                      <Fingerprint
                        className="h-[18px] w-[18px]"
                        strokeWidth={1.75}
                      />
                    </div>
                    <span className="text-xs font-medium text-zinc-400">
                      Passkey
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <div
                      ref={totpRef}
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/12 bg-zinc-900/90 text-zinc-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                    >
                      <KeyRound
                        className="h-[18px] w-[18px]"
                        strokeWidth={1.75}
                      />
                    </div>
                    <span className="text-xs font-medium text-zinc-400">
                      TOTP
                    </span>
                  </div>
                </div>
              </div>

              {/* Live Animated Beams */}
              <AnimatedBeam
                containerRef={hubContainerRef}
                fromRef={webAppRef}
                toRef={hubRef}
                curvature={40}
                duration={3.6}
                delay={0}
                pathColor="#ffffff"
                pathOpacity={0.12}
                gradientStartColor="#ffffff"
                gradientStopColor="#71717a"
              />
              <AnimatedBeam
                containerRef={hubContainerRef}
                fromRef={adminRef}
                toRef={hubRef}
                curvature={0}
                duration={3.4}
                delay={0.45}
                pathColor="#ffffff"
                pathOpacity={0.12}
                gradientStartColor="#e4e4e7"
                gradientStopColor="#52525b"
              />
              <AnimatedBeam
                containerRef={hubContainerRef}
                fromRef={openApiRef}
                toRef={hubRef}
                curvature={-40}
                duration={3.8}
                delay={0.9}
                pathColor="#ffffff"
                pathOpacity={0.12}
                gradientStartColor="#ffffff"
                gradientStopColor="#71717a"
              />
              <AnimatedBeam
                containerRef={hubContainerRef}
                fromRef={passkeyRef}
                toRef={hubRef}
                curvature={32}
                reverse
                duration={3.5}
                delay={0.25}
                pathColor="#ffffff"
                pathOpacity={0.12}
                gradientStartColor="#34d399"
                gradientStopColor="#e4e4e7"
              />
              <AnimatedBeam
                containerRef={hubContainerRef}
                fromRef={totpRef}
                toRef={hubRef}
                curvature={-32}
                reverse
                duration={3.9}
                delay={0.8}
                pathColor="#ffffff"
                pathOpacity={0.12}
                gradientStartColor="#e4e4e7"
                gradientStopColor="#34d399"
              />
            </div>

            <p className="mt-2 text-center text-sm tracking-tight text-zinc-400">
              一次验证，安全通行全部应用
            </p>
          </div>

          {/* Minimal Footer */}
          <p className="relative z-10 text-xs text-zinc-400">
            © 2022–{year} Delbert · PrimeSSO
          </p>
        </div>
      </aside>

      {/* Right Form Panel */}
      <div className="relative flex min-h-dvh flex-col justify-between bg-background p-6 sm:p-10 lg:col-span-6 xl:col-span-5">
        <header className="flex items-center justify-between lg:justify-end">
          <div className="lg:hidden">
            <BrandMark />
          </div>
          <AnimatedThemeToggler />
        </header>

        <main className="flex flex-1 items-center justify-center py-8">
          <BlurFade className="mx-auto w-full max-w-[380px]">
            <RouteTabs
              items={authTabs}
              layoutId="auth-route-tabs"
              className="mb-7 flex w-full"
            />
            <Outlet />
          </BlurFade>
        </main>

        <footer className="py-2 text-center text-xs text-muted-foreground lg:invisible">
          © 2022–{year} Delbert · PrimeSSO
        </footer>
      </div>
    </div>
  );
}
