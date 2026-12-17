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
import { AnimatedShinyText } from '@/components/magicui/animated-shiny-text';
import { AnimatedThemeToggler } from '@/components/magicui/animated-theme-toggler';
import { BlurFade } from '@/components/magicui/blur-fade';
import { BrandMark } from '@/components/ui/brand-mark';
import { RouteTabs } from '@/components/ui/tabs';

const CAPABILITY_TAGS = [
  'RSA 端到端加密',
  'WebAuthn 无密通行',
  '标准 OIDC 协议',
] as const;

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
      {/* Left Showcase Panel (Desktop) */}
      <aside className="relative hidden overflow-hidden border-r border-border bg-zinc-950 text-zinc-50 lg:col-span-6 lg:flex xl:col-span-7">
        <div className="dark relative flex h-full w-full flex-col justify-between p-10 xl:p-12">
          {/* Ambient radial glow + Animated Grid Pattern */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_50%_at_50%_-8%,rgba(255,255,255,0.09),transparent_70%)]"
          />
          <AnimatedGridPattern
            numSquares={28}
            maxOpacity={0.14}
            duration={4}
            className="fill-zinc-400/20 stroke-zinc-400/15 [mask-image:radial-gradient(620px_circle_at_center,white,transparent)]"
          />

          {/* Top Brand */}
          <div className="relative z-10 flex items-center justify-between">
            <BrandMark />
            <span className="font-mono text-[11px] tracking-wider text-zinc-500 uppercase">
              Identity Hub
            </span>
          </div>

          {/* Centerpiece */}
          <div className="relative z-10 mx-auto my-auto w-full max-w-[540px] py-8">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1 text-xs backdrop-blur-xs">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)]" />
              <AnimatedShinyText className="text-zinc-300">
                统一身份认证 · OIDC / Passkey
              </AnimatedShinyText>
            </div>

            <h2 className="mt-5 text-3xl font-semibold tracking-tight text-white xl:text-4xl">
              一次验证，安全通行全部应用
            </h2>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-zinc-400 xl:text-[15px]">
              基于标准 OIDC 协议与 WebAuthn 无密通行，在统一入口守护每一次身份授权。
            </p>

            {/* Live Interactive AnimatedBeam Identity Hub Card */}
            <div
              ref={hubContainerRef}
              className="relative mt-8 overflow-hidden rounded-2xl border border-white/10 bg-zinc-900/60 px-6 py-7 shadow-[inset_0_1px_0_rgba(255,255,255,0.07),0_24px_48px_-24px_rgba(0,0,0,0.85)] backdrop-blur-md"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent"
              />

              <div className="relative z-10 grid grid-cols-[1fr_auto_1fr] items-center gap-6">
                {/* Left Nodes: Connected Applications */}
                <div className="flex flex-col items-end gap-5">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-medium text-zinc-300">
                      Web 应用
                    </span>
                    <div
                      ref={webAppRef}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 bg-zinc-950 text-zinc-200 shadow-sm"
                    >
                      <Globe className="h-4 w-4" strokeWidth={1.75} />
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-xs font-medium text-zinc-300">
                      管理后台
                    </span>
                    <div
                      ref={adminRef}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 bg-zinc-950 text-zinc-200 shadow-sm"
                    >
                      <LayoutGrid className="h-4 w-4" strokeWidth={1.75} />
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-xs font-medium text-zinc-300">
                      开放平台
                    </span>
                    <div
                      ref={openApiRef}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 bg-zinc-950 text-zinc-200 shadow-sm"
                    >
                      <Terminal className="h-4 w-4" strokeWidth={1.75} />
                    </div>
                  </div>
                </div>

                {/* Center Hub: PrimeSSO */}
                <div className="flex flex-col items-center gap-2.5">
                  <div
                    ref={hubRef}
                    className="flex h-16 w-16 items-center justify-center rounded-full border border-white/25 bg-zinc-950 text-white ring-4 ring-white/[0.05] shadow-[0_0_32px_-4px_rgba(255,255,255,0.22)]"
                  >
                    <ShieldCheck className="h-7 w-7" strokeWidth={1.75} />
                  </div>
                  <span className="font-mono text-[11px] font-medium tracking-wide text-zinc-300">
                    PrimeSSO
                  </span>
                </div>

                {/* Right Nodes: Verification Factors */}
                <div className="flex flex-col items-start gap-8">
                  <div className="flex items-center gap-3">
                    <div
                      ref={passkeyRef}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-emerald-400/25 bg-zinc-950 text-emerald-300 shadow-sm"
                    >
                      <Fingerprint className="h-4 w-4" strokeWidth={1.75} />
                    </div>
                    <span className="text-xs font-medium text-zinc-300">
                      Passkey
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <div
                      ref={totpRef}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 bg-zinc-950 text-zinc-200 shadow-sm"
                    >
                      <KeyRound className="h-4 w-4" strokeWidth={1.75} />
                    </div>
                    <span className="text-xs font-medium text-zinc-300">
                      TOTP 令牌
                    </span>
                  </div>
                </div>
              </div>

              {/* 5 Live Animated Beams */}
              <AnimatedBeam
                containerRef={hubContainerRef}
                fromRef={webAppRef}
                toRef={hubRef}
                curvature={32}
                duration={3.6}
                delay={0}
                pathColor="#ffffff"
                pathOpacity={0.14}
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
                pathOpacity={0.14}
                gradientStartColor="#e4e4e7"
                gradientStopColor="#52525b"
              />
              <AnimatedBeam
                containerRef={hubContainerRef}
                fromRef={openApiRef}
                toRef={hubRef}
                curvature={-32}
                duration={3.8}
                delay={0.9}
                pathColor="#ffffff"
                pathOpacity={0.14}
                gradientStartColor="#ffffff"
                gradientStopColor="#71717a"
              />
              <AnimatedBeam
                containerRef={hubContainerRef}
                fromRef={passkeyRef}
                toRef={hubRef}
                curvature={26}
                reverse
                duration={3.5}
                delay={0.25}
                pathColor="#ffffff"
                pathOpacity={0.14}
                gradientStartColor="#34d399"
                gradientStopColor="#e4e4e7"
              />
              <AnimatedBeam
                containerRef={hubContainerRef}
                fromRef={totpRef}
                toRef={hubRef}
                curvature={-26}
                reverse
                duration={3.9}
                delay={0.8}
                pathColor="#ffffff"
                pathOpacity={0.14}
                gradientStartColor="#e4e4e7"
                gradientStopColor="#34d399"
              />
            </div>
          </div>

          {/* Bottom Capability Tags + Copyright */}
          <div className="relative z-10 flex flex-col gap-4 border-t border-white/10 pt-6">
            <div className="flex flex-wrap items-center gap-2">
              {CAPABILITY_TAGS.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center rounded-md border border-white/10 bg-white/[0.03] px-2.5 py-1 text-xs font-medium text-zinc-300"
                >
                  {tag}
                </span>
              ))}
            </div>
            <p className="text-xs text-zinc-500">
              © 2022–{year} Delbert · PrimeSSO
            </p>
          </div>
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
