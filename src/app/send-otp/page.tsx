import type { Metadata } from 'next';
import { SuspendedRoute } from '@/app/_shell/RouteFallback';
import View from '@/views/SendOtp';

export const metadata: Metadata = { title: 'Verify', robots: { index: false, follow: false } };

export default function Page() {
  return (
    <SuspendedRoute fullScreen>
      <View />
    </SuspendedRoute>
  );
}
