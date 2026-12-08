import type { Metadata } from 'next';
import { WithHomeLayout } from '@/app/_shell/RouteFallback';
import View from '@/views/Home';

export const metadata: Metadata = {
  title: { absolute: 'Printer Point - Printers, Ink, Toner & Spares' },
  description: 'Shop printers, original ink and toner cartridges, printer spares and office supplies online at Printer Point.',
  alternates: { canonical: '/' },
};

export default function Page() {
  return (
    <WithHomeLayout>
      <View />
    </WithHomeLayout>
  );
}
