import type { Metadata } from 'next';
import { JsonLd } from '@/app/_seo/JsonLd';
import { getHomeServerData, getOrganizationJsonLd } from '@/app/_seo/site';
import HomeLayout from '@/Layout/HomeLayout';
import View from '@/views/Home';

export const metadata: Metadata = {
  title: { absolute: 'Printer Point - Printers, Ink, Toner & Spares' },
  description: 'Shop printers, original ink and toner cartridges, printer spares and office supplies online at Printer Point.',
  alternates: { canonical: '/' },
};

export default async function Page() {
  const [serverData, jsonLd] = await Promise.all([getHomeServerData(), getOrganizationJsonLd()]);

  return (
    <>
      <JsonLd data={jsonLd} />
      <HomeLayout>
        <View serverData={serverData} />
      </HomeLayout>
    </>
  );
}
