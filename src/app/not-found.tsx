import type { Metadata } from 'next';

import { SuspendedRoute } from '@/app/_shell/RouteFallback';
import View from '@/views/NotFound';

export const metadata: Metadata = { title: 'Page not found', robots: { index: false } };

export default function NotFound() {
  return (
    <SuspendedRoute fullScreen>
      <View />
    </SuspendedRoute>
  );
}
