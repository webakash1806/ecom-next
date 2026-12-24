import type { CSSProperties, ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';

import { Printer } from 'lucide-react';

import PrefetchLink from '@/components/PrefetchLink';
import StoreLogo from '@/components/StoreLogo';
import { cn } from '@/lib/utils';

interface AuthLayoutProps {
  children: ReactNode;
  title?: string;
  showShowcase?: boolean;
  fullScreen?: boolean;
}

const PARTICLES = Array.from({ length: 6 }, (_, i) => ({
  id: i,
  left: `${Math.random() * 100}%`,
  top: `${Math.random() * 100}%`,
  duration: `${10 + Math.random() * 10}s`,
  delay: `${Math.random() * 5}s`,
}));

const AuthLayout = ({
  children,
  title,
  showShowcase = false,
  fullScreen = false,
}: AuthLayoutProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsLoaded(true);
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleMouseMove = (e: MouseEvent) => {
      const { left, top, width, height } = container.getBoundingClientRect();
      const x = (e.clientX - left) / width;
      const y = (e.clientY - top) / height;

      const rotateX = (y - 0.5) * -15;
      const rotateY = (x - 0.5) * 15;

      container.style.setProperty('--rotate-x', `${rotateX}deg`);
      container.style.setProperty('--rotate-y', `${rotateY}deg`);
    };

    const handleMouseLeave = () => {
      container.style.setProperty('--rotate-x', '0deg');
      container.style.setProperty('--rotate-y', '0deg');
    };

    container.addEventListener('mousemove', handleMouseMove);
    container.addEventListener('mouseleave', handleMouseLeave);
    return () => {
      container.removeEventListener('mousemove', handleMouseMove);
      container.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, []);
  if (!showShowcase) {
    return (
      <div
        className={cn(
          'bg-background flex w-full items-center justify-center p-0 md:p-8',
          fullScreen ? 'min-h-screen' : 'min-h-[80vh]'
        )}
      >
        <div className="bg-card md:border-border/40 w-full max-w-5xl overflow-hidden rounded-none border-0 p-0 shadow-none md:rounded-[32px] md:border md:p-10 md:shadow-[0_20px_60px_-15px_rgba(0,0,0,0.05)]">
          {title && (
            <div className="mb-4 p-2 md:p-0">
              <span className="text-foreground font-serif text-xl font-semibold tracking-tight">
                {title}
              </span>
            </div>
          )}
          <div className="w-full p-2 md:p-0">{children}</div>
          <div className="px-2 pt-4 text-center md:px-0">
            <p className="text-xs text-slate-500">
              Need support?{' '}
              <PrefetchLink to="/contact" className="font-semibold text-[#1b4f89] hover:underline">
                Contact us
              </PrefetchLink>
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="selection:bg-primary/10 relative min-h-screen w-full overflow-x-hidden bg-white">
      {/* Restored Atmospheric Background (Truly Transparent Feel) */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <div className="bg-primary/10 absolute -top-[10%] -left-[10%] h-[50rem] w-[50rem] rounded-full blur-[130px]" />
        <div className="bg-secondary/10 absolute -right-[10%] -bottom-[10%] h-[40rem] w-[40rem] rounded-full blur-[110px]" />
        <div className="absolute top-1/2 left-1/2 h-[55rem] w-[55rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-indigo-50/20 blur-[150px]" />

        {/* Modern Dot Pattern Overlay */}
        <div className="absolute inset-0 bg-[radial-gradient(circle,_#e2e8f0_1px,_transparent_1px)] bg-[length:32px_32px] opacity-[0.4]" />
      </div>

      <div className="relative z-10 mx-auto grid min-h-screen w-full max-w-[1700px] grid-cols-1 lg:grid-cols-[1fr_1fr]">
        {/* Left Side: Showcase (Truly Seamless & High-Impact) */}
        <section className="relative hidden items-start justify-center overflow-hidden py-10 lg:flex">
          <div className="relative z-20 flex w-full max-w-lg flex-col items-start text-left">
            {/* Logo Overlapping Hero */}
            <div className="relative z-40 mb-[-4rem]">
              <PrefetchLink
                to="/"
                className="inline-flex items-center transition-all hover:scale-[1.05]"
              >
                <StoreLogo className="h-16 w-auto object-contain drop-shadow-2xl" />
              </PrefetchLink>
            </div>

            {/* Extreme Hero Visual - Integrated Truly Transparent PNG */}
            <div
              ref={containerRef}
              className="auth-3d-tilt relative mb-2 flex h-80 w-80 cursor-pointer items-center justify-center self-start md:h-96 md:w-96 lg:h-[480px] lg:w-[480px]"
            >
              {/* Dynamic Backglows for Depth - Extreme Pulsing */}
              <div className="auth-hyper-glow bg-primary/20 absolute h-80 w-80 rounded-full blur-[100px]" />
              <div className="auth-hyper-glow bg-secondary/15 absolute h-60 w-60 rounded-full blur-[80px] delay-2000" />

              {/* Data Particles Overlay */}
              <div className="absolute inset-0 z-20 overflow-visible">
                {/* Random places, so only once the browser has taken over the server's page. */}
                {(isLoaded ? PARTICLES : []).map((p) => (
                  <div
                    key={p.id}
                    className="auth-particle bg-primary/40 absolute h-1 w-1 rounded-full shadow-[0_0_10px_rgba(var(--primary),0.5)]"
                    style={
                      {
                        left: p.left,
                        top: p.top,
                        '--particle-duration': p.duration,
                        '--particle-delay': p.delay,
                      } as CSSProperties
                    }
                  />
                ))}
              </div>

              <img
                src="/printer_rocket_pure_white_1772520656316-removebg-preview.png"
                alt="Printer Rocket"
                className={cn(
                  'auth-hero-float auth-visual-layer relative z-30 h-full w-full object-contain transition-all duration-1000',
                  !isLoaded && 'scale-90 opacity-0',
                  isLoaded && 'scale-100 opacity-100'
                )}
              />

              {/* Complex Orbital Effects - Multiple Layers */}
              <div className="auth-orbit border-primary/25 absolute inset-0 rounded-full border border-dashed" />
              <div className="auth-orbit-reverse border-secondary/20 absolute inset-10 rounded-full border border-dashed opacity-60" />
              <div className="auth-orbit border-primary/15 absolute inset-20 rounded-full border border-dashed opacity-40" />

              {/* Scanned Light Ray */}
              <div className="auth-scanline via-primary/10 pointer-events-none absolute inset-x-0 z-40 h-1/2 bg-gradient-to-b from-transparent to-transparent" />
            </div>

            <div className="auth-content-fade-in max-w-sm text-left">
              <h1 className="text-3xl leading-none font-black tracking-tight text-slate-800 xl:text-3xl">
                Smart Printing.
                <br />
                <span className="text-primary auth-gradient-text">Reimagined.</span>
              </h1>
              <p className="mt-[-4px] text-base leading-relaxed font-medium text-slate-500">
                Experience the next generation of printing solutions. Fast, secure, and purely
                professional.
              </p>
            </div>

            <div className="mt-4 flex items-center gap-3 text-xs font-semibold text-slate-400">
              <span>© 2026 Printer Point Inc.</span>
              <span className="h-1 w-1 rounded-full bg-slate-200" />
              <span>Professional Series</span>
            </div>
          </div>

          {/* Seamless Decorative Elements */}
          <div className="absolute -right-20 -bottom-20 h-96 w-96 rotate-12 opacity-[0.015]">
            <Printer className="text-primary h-full w-full" strokeWidth={0.5} />
          </div>
        </section>

        {/* Right Side: Form Content - Extreme Mobile Focus */}
        <section className="relative flex min-h-screen flex-col items-center justify-center p-2 pt-2 pb-12 md:p-6 lg:p-8">
          <div className="w-full max-w-[480px]">
            {/* Mobile Header: Navigation (Left) + Logo (Right) */}
            <div className="mb-3 flex items-center justify-center pt-2 lg:hidden">
              <PrefetchLink to="/" className="flex items-center">
                <StoreLogo className="h-11 w-auto object-contain" />
              </PrefetchLink>
            </div>

            <div className="animate-in fade-in zoom-in-95 duration-500">{children}</div>
            <div className="pt-5 text-center">
              <p className="text-xs text-slate-500">
                Need support?{' '}
                <PrefetchLink
                  to="/contact"
                  className="font-semibold text-[#1b4f89] hover:underline"
                >
                  Contact us
                </PrefetchLink>
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default AuthLayout;
