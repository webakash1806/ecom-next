import type { Metadata } from 'next';
import { WithHomeLayout } from '@/app/_shell/RouteFallback';
import View from '@/views/OrderConfirmation';

export const metadata: Metadata = { title: 'Order Confirmation', robots: { index: false, follow: false } };

export default function Page() {
  return (
    <WithHomeLayout>
      <View />
    </WithHomeLayout>
  );
}
