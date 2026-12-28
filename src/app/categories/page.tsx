import type { Metadata } from 'next';
import { connection } from 'next/server';

import HomeLayout from '@/Layout/HomeLayout';
import { getCategoryList } from '@/app/_seo/site';
import View from '@/views/Categories';

export const metadata: Metadata = {
  title: 'Categories',
  description: 'Browse printers, cartridges, spares and supplies by category.',
  alternates: { canonical: '/categories' },
};

export default async function Page() {
  await connection(); // the page shows the search words in its address, so it is made per visit
  const serverCategories = await getCategoryList();

  return (
    <HomeLayout>
      <View serverCategories={serverCategories} />
    </HomeLayout>
  );
}
