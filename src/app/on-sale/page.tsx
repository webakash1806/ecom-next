import type { Metadata } from 'next';
import HomeLayout from '@/Layout/HomeLayout';
import { type SearchParams, getShopProducts } from '@/app/_seo/site';
import View from '@/views/OnSale';

export const metadata: Metadata = {
  title: 'On Sale',
  description: 'Discounted printers, ink, toner and spares.',
  alternates: { canonical: '/on-sale' },
};

export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const serverProducts = await getShopProducts(searchParams, undefined, true);

  return (
    <HomeLayout>
      <View serverProducts={serverProducts} />
    </HomeLayout>
  );
}
