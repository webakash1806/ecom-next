import type { Metadata } from 'next';
import { WithHomeLayout } from '@/app/_shell/RouteFallback';
import View from '@/views/PaymentCallback';

export const metadata: Metadata = { title: 'Payment', robots: { index: false, follow: false } };

export default function Page() {
  return (
    <WithHomeLayout>
      <View />
    </WithHomeLayout>
  );
}
