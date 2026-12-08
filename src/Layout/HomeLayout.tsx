'use client';

import React, { Suspense, lazy, useEffect, useState } from 'react';

import Header from '@/components/Header';

const BottomNav = lazy(() => import('@/components/BottomNav'));
const Footer = lazy(() => import('@/components/Footer'));
const ServiceHighlights = lazy(() => import('@/components/home/ServiceHighlights'));

type IdleWindow = Window & {
  cancelIdleCallback?: (handle: number) => void;
  requestIdleCallback?: (callback: () => void) => number;
};

interface HomeLayoutProps {
  children: React.ReactNode;
}

const HomeLayout: React.FC<HomeLayoutProps> = ({ children }) => {
  const [showDeferredChrome, setShowDeferredChrome] = useState(false);

  useEffect(() => {
    const typedWindow = window as IdleWindow;

    if (typedWindow.requestIdleCallback) {
      const handle = typedWindow.requestIdleCallback(() => {
        setShowDeferredChrome(true);
      });

      return () => {
        typedWindow.cancelIdleCallback?.(handle);
      };
    }

    const timeoutId = window.setTimeout(() => {
      setShowDeferredChrome(true);
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, []);

  return (
    <div className="bg-background text-foreground flex min-h-screen flex-col">
      <Header />

      <main className="flex-1 pb-16 md:pb-0">{children}</main>

      {showDeferredChrome ? (
        <Suspense fallback={null}>
          <div className="mb-16 md:mb-0">
            <ServiceHighlights />
            <Footer />
          </div>

          <BottomNav />
        </Suspense>
      ) : null}
    </div>
  );
};

export default HomeLayout;
