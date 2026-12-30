import type { Metadata } from 'next';
import { permanentRedirect } from 'next/navigation';

import HomeLayout from '@/Layout/HomeLayout';
import { type SearchParams, getShopProducts, toQuery } from '@/app/_seo/site';
import { getPlainListPage } from '@/components/shop/shop-query.helpers';
import View from '@/views/Shop';

type Props = { searchParams: SearchParams };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const page = getPlainListPage(toQuery(await searchParams)) ?? 1;
  return {
    title: page > 1 ? `Shop - Page ${page}` : 'Shop',
    description: 'Shop printers, ink and toner cartridges, spares and office supplies.',
    alternates: { canonical: page > 1 ? `/shop/?page=${page}` : '/shop' },
  };
}

export default async function Page({ searchParams }: Props) {
  const serverProducts = await getShopProducts(searchParams);
  // Past the end, such as an old link to a page that is no longer there
  if (serverProducts && serverProducts.page > 1 && serverProducts.results.length === 0) permanentRedirect('/shop/');

  return (
    <HomeLayout>
      <View serverProducts={serverProducts} />
    </HomeLayout>
  );
}
