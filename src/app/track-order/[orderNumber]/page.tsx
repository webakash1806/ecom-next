import type { Metadata } from 'next';
import { WithHomeLayout } from '@/app/_shell/RouteFallback';
import View from '@/views/TrackOrder';

export const metadata: Metadata = { title: 'Track Order', robots: { index: false, follow: false } };

export default function Page() {
  return (
    <WithHomeLayout>
      <View />
    </WithHomeLayout>
  );
}
