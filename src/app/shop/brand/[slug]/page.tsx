import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { WithHomeLayout } from '@/app/_shell/RouteFallback';
import { getBrand, toDescription } from '@/app/_seo/site';
import { getBrandPath } from '@/helpers/catalog.helpers';
import View from '@/views/BrandDetail';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { data: brand, missing } = await getBrand(slug);
  if (missing) notFound();
  if (!brand) return { title: 'Brand' };

  const description = toDescription(
    brand.description,
    `Shop genuine ${brand.name} printers, ink, toner and spares online.`
  );
  const path = getBrandPath(brand.slug);

  return {
    title: brand.name,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: brand.name,
      description,
      url: path,
      images: brand.imageUrl ? [{ url: brand.imageUrl, alt: brand.name }] : undefined,
    },
  };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  if ((await getBrand(slug)).missing) notFound();

  return (
    <WithHomeLayout>
      <View />
    </WithHomeLayout>
  );
}
