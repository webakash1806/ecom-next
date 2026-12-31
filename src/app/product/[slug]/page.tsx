import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import HomeLayout from '@/Layout/HomeLayout';
import { JsonLd } from '@/app/_seo/JsonLd';
import {
  SITE_URL,
  getBreadcrumbJsonLd,
  getCategoryTrail,
  getProduct,
  getSeoText,
  toCategoryCrumbs,
  toDescription,
} from '@/app/_seo/site';
import { SHOP_PATH, getProductPath } from '@/helpers/catalog.helpers';
import { pickVariation } from '@/helpers/variation-link.helpers';
import { catalogProductDetailSchema } from '@/types/catalog.types';
import View from '@/views/ProductDetail';

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const primaryImage = (images: { url: string; isPrimary: boolean }[] = []) =>
  (images.find((image) => image.isPrimary) ?? images[0])?.url;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { data: product, missing } = await getProduct(slug);
  if (missing) notFound();
  if (!product) return { title: 'Product' };

  const { title, shareTitle, description } = getSeoText(
    product,
    product.shortDescription,
    product.description,
    product.name
  );
  const image = primaryImage(product.images);
  const path = getProductPath(product.slug);

  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: 'website',
      title: shareTitle,
      description,
      url: path,
      images: image ? [{ url: image, alt: product.name }] : undefined,
    },
    twitter: { card: 'summary_large_image', title: shareTitle, description, images: image ? [image] : undefined },
  };
}

export default async function Page({ params, searchParams }: Props) {
  const { slug } = await params;
  const { data: product, missing } = await getProduct(slug);
  if (missing) notFound();
  const trail = product
    ? await getCategoryTrail(
        product.categories.map(({ id }) => id),
        product.name
      )
    : [];

  // The option the page will show, so the price Google reads is the one the buyer sees.
  const query = new URLSearchParams(
    Object.entries(await searchParams).flatMap(([key, value]) =>
      typeof value === 'string' ? [[key, value]] : []
    )
  );
  const variation = pickVariation(product?.variations ?? [], query.toString());
  const offer = variation ?? product;
  const offerPrice = variation
    ? ((variation.onSale ? variation.salePrice : null) ?? variation.price ?? variation.regularPrice)
    : product?.price;
  const linkQuery = variation?.linkQuery ? `?${variation.linkQuery}` : '';

  // schema.org Product so search results can show price and stock.
  const jsonLd = product
    ? {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: product.name,
        sku: offer?.sku ?? product.sku ?? undefined,
        description: toDescription(product.shortDescription, product.description),
        image: product.images.map((image) => image.url),
        brand: product.brand ? { '@type': 'Brand', name: product.brand.name } : undefined,
        aggregateRating:
          product.ratingCount > 0
            ? { '@type': 'AggregateRating', ratingValue: product.averageRating, reviewCount: product.ratingCount }
            : undefined,
        offers: offerPrice
          ? {
              '@type': 'Offer',
              url: `${SITE_URL}${getProductPath(product.slug)}/${linkQuery}`,
              priceCurrency: product.currency || 'INR',
              price: offerPrice,
              availability:
                offer?.stockStatus === 'instock'
                  ? 'https://schema.org/InStock'
                  : offer?.stockStatus === 'onbackorder'
                    ? 'https://schema.org/BackOrder'
                    : 'https://schema.org/OutOfStock',
            }
          : undefined,
      }
    : null;

  return (
    <>
      {jsonLd ? <JsonLd data={jsonLd} /> : null}
      {product ? (
        <JsonLd
          data={getBreadcrumbJsonLd([
            { name: 'Products', path: SHOP_PATH },
            ...toCategoryCrumbs(trail),
          ])}
        />
      ) : null}
      <HomeLayout hasBottomNav={false}>
        <View serverProduct={catalogProductDetailSchema.safeParse(product).data} trail={trail} />
      </HomeLayout>
    </>
  );
}
