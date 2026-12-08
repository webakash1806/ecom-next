import type { Metadata } from 'next';
import { WithHomeLayout } from '@/app/_shell/RouteFallback';
import View from '@/views/Shop';

export const metadata: Metadata = {
  title: 'Shop',
  description: 'Shop printers, ink and toner cartridges, spares and office supplies.',
  alternates: { canonical: '/product' },
};

export default function Page() {
  return (
    <WithHomeLayout>
      <View />
    </WithHomeLayout>
  );
}
