import type { Metadata } from 'next';
import { SuspendedRoute } from '@/app/_shell/RouteFallback';
import View from '@/views/ResetPassword';

export const metadata: Metadata = { title: 'Reset Password', robots: { index: false, follow: false } };

export default function Page() {
  return (
    <SuspendedRoute fullScreen>
      <View />
    </SuspendedRoute>
  );
}
