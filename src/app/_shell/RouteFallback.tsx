'use client';

import { type ReactNode, Suspense } from 'react';

import HomeLayout from '@/Layout/HomeLayout';

// Same loading state and wrappers App.tsx used around each route.
export const PageFallback = ({ fullScreen = false }: { fullScreen?: boolean }) => (
  <div
    className={`mx-auto flex w-full max-w-[1400px] items-center justify-center px-4 py-12 text-sm font-medium text-slate-500 ${
      fullScreen ? 'min-h-screen' : 'min-h-[40vh]'
    }`}
  >
    Loading...
  </div>
);

export const SuspendedRoute = ({
  children,
  fullScreen = false,
}: {
  children: ReactNode;
  fullScreen?: boolean;
}) => <Suspense fallback={<PageFallback fullScreen={fullScreen} />}>{children}</Suspense>;

/** Its Suspense box makes React send "Loading..." first, so pages sent with products use HomeLayout alone. */
export const WithHomeLayout = ({ children }: { children: ReactNode }) => (
  <HomeLayout>
    <SuspendedRoute>{children}</SuspendedRoute>
  </HomeLayout>
);
