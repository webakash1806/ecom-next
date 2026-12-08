import type { Metadata } from 'next';
import { SuspendedRoute } from '@/app/_shell/RouteFallback';
import View from '@/views/DealOfTheDay';

export const metadata: Metadata = {
  title: 'Deal of the Day',
  description: "Today's best deals on printers, ink and toner.",
  alternates: { canonical: '/deal-of-the-day' },
};

export default function Page() {
  return (
    <SuspendedRoute fullScreen>
      <View />
    </SuspendedRoute>
  );
}
