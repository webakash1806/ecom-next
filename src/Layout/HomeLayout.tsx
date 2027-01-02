'use client';

import React, { Suspense, useEffect, useState } from 'react';

import Footer from '@/components/Footer';
import Header from '@/components/Header';
import ServiceHighlights from '@/components/home/ServiceHighlights';
import { lazyPart } from '@/lib/lazy';

const BottomNav = lazyPart(() => import('@/components/BottomNav'));

type IdleWindow = Window & {
  cancelIdleCallback?: (handle: number) => void;
  requestIdleCallback?: (callback: () => void) => number;
};

interface HomeLayoutProps {
  children: React.ReactNode;
  /** The phone's bottom menu. Without it the page has its own bar there, on every screen size. */
  hasBottomNav?: boolean;
}

const HomeLayout: React.FC<HomeLayoutProps> = ({ children, hasBottomNav = true }) => {
  const [showBottomNav, setShowBottomNav] = useState(false);

  useEffect(() => {
    const typedWindow = window as IdleWindow;

    if (typedWindow.requestIdleCallback) {
      const handle = typedWindow.requestIdleCallback(() => {
        setShowBottomNav(true);
      });

      return () => {
        typedWindow.cancelIdleCallback?.(handle);
      };
    }

    const timeoutId = window.setTimeout(() => {
      setShowBottomNav(true);
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, []);

  return (
    <div className="bg-background text-foreground flex min-h-screen flex-col">
      <Header />

      <main className={`flex-1 md:pb-0 ${hasBottomNav ? 'pb-16' : ''}`}>{children}</main>

      {/* Sent with the page: its links are for search engines that do not run the page's code too. */}
      <div className={`mb-16 ${hasBottomNav ? 'md:mb-0' : ''}`}>
        <ServiceHighlights />
        <Footer />
      </div>

      {hasBottomNav && showBottomNav ? (
        <Suspense fallback={null}>
          <BottomNav />
        </Suspense>
      ) : null}
    </div>
  );
};

export default HomeLayout;
