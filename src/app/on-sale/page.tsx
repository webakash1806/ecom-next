import type { Metadata } from 'next';
import { WithHomeLayout } from '@/app/_shell/RouteFallback';
import View from '@/views/OnSale';

export const metadata: Metadata = {
  title: 'On Sale',
  description: 'Discounted printers, ink, toner and spares.',
  alternates: { canonical: '/on-sale' },
};

export default function Page() {
  return (
    <WithHomeLayout>
      <View />
    </WithHomeLayout>
  );
}
