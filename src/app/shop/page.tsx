import type { Metadata } from 'next';
import HomeLayout from '@/Layout/HomeLayout';
import { type SearchParams, getShopProducts } from '@/app/_seo/site';
import View from '@/views/Shop';

export const metadata: Metadata = {
  title: 'Shop',
  description: 'Shop printers, ink and toner cartridges, spares and office supplies.',
  alternates: { canonical: '/shop' },
};

export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const serverProducts = await getShopProducts(searchParams);

  return (
    <HomeLayout>
      <View serverProducts={serverProducts} />
    </HomeLayout>
  );
}
