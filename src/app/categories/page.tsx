import type { Metadata } from 'next';
import { WithHomeLayout } from '@/app/_shell/RouteFallback';
import View from '@/views/Categories';

export const metadata: Metadata = {
  title: 'Categories',
  description: 'Browse printers, cartridges, spares and supplies by category.',
  alternates: { canonical: '/categories' },
};

export default function Page() {
  return (
    <WithHomeLayout>
      <View />
    </WithHomeLayout>
  );
}
