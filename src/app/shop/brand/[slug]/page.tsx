import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import HomeLayout from '@/Layout/HomeLayout';
import { JsonLd } from '@/app/_seo/JsonLd';
import { getBrand, getBrandProducts, getBreadcrumbJsonLd, toDescription } from '@/app/_seo/site';
import { getBrandPath } from '@/helpers/catalog.helpers';
import { catalogBrandSchema } from '@/types/catalog.types';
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
  const [{ data: brand, missing }, serverProducts] = await Promise.all([
    getBrand(slug),
    getBrandProducts(decodeURIComponent(slug)),
  ]);
  if (missing) notFound();

  return (
    <>
      {brand ? (
        <JsonLd
          data={getBreadcrumbJsonLd([
            { name: 'Brands', path: '/brands' },
            { name: brand.name, path: getBrandPath(brand.slug) },
          ])}
        />
      ) : null}
      <HomeLayout>
        <View serverBrand={catalogBrandSchema.safeParse(brand).data} serverProducts={serverProducts} />
      </HomeLayout>
    </>
  );
}
