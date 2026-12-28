import type { Metadata } from 'next';
import { connection } from 'next/server';

import HomeLayout from '@/Layout/HomeLayout';
import { getBrandList } from '@/app/_seo/site';
import View from '@/views/Brands';

export const metadata: Metadata = {
  title: 'Brands',
  description: 'Shop printers, ink, toner and spares by brand.',
  alternates: { canonical: '/brands' },
};

export default async function Page() {
  await connection(); // the page shows the search words in its address, so it is made per visit
  const serverBrands = await getBrandList();

  return (
    <HomeLayout>
      <View serverBrands={serverBrands} />
    </HomeLayout>
  );
}
