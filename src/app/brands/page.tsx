import type { Metadata } from 'next';
import { WithHomeLayout } from '@/app/_shell/RouteFallback';
import View from '@/views/Brands';

export const metadata: Metadata = {
  title: 'Brands',
  description: 'Shop printers, ink, toner and spares by brand.',
  alternates: { canonical: '/brands' },
};

export default function Page() {
  return (
    <WithHomeLayout>
      <View />
    </WithHomeLayout>
  );
}
