import type { Metadata } from 'next';

import { SuspendedRoute } from '@/app/_shell/RouteFallback';
import View from '@/views/auth/OAuthCallbackPage';

export const metadata: Metadata = { title: 'Signing in', robots: { index: false, follow: false } };

export default function Page() {
  return (
    <SuspendedRoute fullScreen>
      <View />
    </SuspendedRoute>
  );
}
