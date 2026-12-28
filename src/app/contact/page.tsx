import type { Metadata } from 'next';
import HomeLayout from '@/Layout/HomeLayout';
import View from '@/views/Contact';

export const metadata: Metadata = {
  title: 'Contact Us',
  description: 'Get in touch with Printer Point for orders, support and bulk enquiries.',
  alternates: { canonical: '/contact' },
};

export default function Page() {
  return (
    <HomeLayout>
      <View />
    </HomeLayout>
  );
}
