import type { Metadata } from 'next';
import { WithHomeLayout } from '@/app/_shell/RouteFallback';
import View from '@/views/PayOrder';

export const metadata: Metadata = { title: 'Pay for Order', robots: { index: false, follow: false } };

export default function Page() {
  return (
    <WithHomeLayout>
      <View />
    </WithHomeLayout>
  );
}
