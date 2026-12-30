import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import HomeLayout from '@/Layout/HomeLayout';
import { JsonLd } from '@/app/_seo/JsonLd';
import { getBrandText } from '@/app/_seo/listPageText';
import { getBrand, getBrandProducts, getBreadcrumbJsonLd, getSeoText } from '@/app/_seo/site';
import { getBrandPath } from '@/helpers/catalog.helpers';
import { catalogBrandSchema } from '@/types/catalog.types';
import View from '@/views/BrandDetail';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { data: brand, missing } = await getBrand(slug);
  if (missing) notFound();
  if (!brand) return { title: 'Brand' };

  const text = getBrandText(brand);
  const { title, shareTitle, description } = getSeoText(
    { ...brand, name: text.title },
    brand.description,
    text.description
  );
  const path = getBrandPath(brand.slug);

  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: shareTitle,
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
