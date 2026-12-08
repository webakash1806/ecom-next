import type { Metadata } from 'next';
import { WithHomeLayout } from '@/app/_shell/RouteFallback';
import View from '@/views/TrackOrder';

export const metadata: Metadata = {
  title: 'Track Order',
  description: 'Track the delivery status of your Printer Point order.',
  alternates: { canonical: '/track-order' },
};

export default function Page() {
  return (
    <WithHomeLayout>
      <View />
    </WithHomeLayout>
  );
}
