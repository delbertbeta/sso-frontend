import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';

import { AnimatedGridPattern } from '@/components/magicui/animated-grid-pattern';
import { AnimatedThemeToggler } from '@/components/magicui/animated-theme-toggler';
import { BlurFade } from '@/components/magicui/blur-fade';
import { BrandMark } from '@/components/ui/brand-mark';
import { Button } from '@/components/ui/button';

export function NotFoundPage() {
  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-clip bg-background text-foreground">
      <AnimatedGridPattern
        numSquares={24}
        maxOpacity={0.09}
        duration={4}
        className="[mask-image:radial-gradient(560px_circle_at_center,white,transparent)]"
      />

      <header className="relative z-10 flex items-center justify-between px-5 py-4 sm:px-8 sm:py-5">
        <BrandMark />
        <AnimatedThemeToggler />
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-8">
        <BlurFade className="flex max-w-sm flex-col items-center text-center">
          <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-card text-foreground shadow-xs">
            <Compass className="h-6 w-6" strokeWidth={1.75} />
          </div>

          <p className="font-mono text-6xl font-semibold tracking-tighter tabular-nums text-foreground">
            404
          </p>

          <h1 className="mt-3 text-lg font-semibold tracking-tight text-foreground">
            页面走丢了
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            你访问的地址不存在，或对应页面已被移动。
          </p>

          <Button asChild className="mt-6 h-10 gap-2 px-5">
            <Link to="/">
              <ArrowLeft className="h-4 w-4" strokeWidth={1.85} />
              返回总览
            </Link>
          </Button>
        </BlurFade>
      </main>
    </div>
  );
}
