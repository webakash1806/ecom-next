import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { WithHomeLayout } from '@/app/_shell/RouteFallback';
import { getCategoryDetails, toDescription } from '@/app/_seo/site';
import { getCategoryPath } from '@/helpers/catalog.helpers';
import View from '@/views/CategoryDetail';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { data, missing } = await getCategoryDetails(slug);
  if (missing) notFound();
  const category = data?.category;
  if (!category) return { title: 'Category' };

  const description = toDescription(category.description, `Shop ${category.name} online at the best prices.`);
  const path = getCategoryPath(category.slug);

  return {
    title: category.name,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: category.name,
      description,
      url: path,
      images: category.imageUrl ? [{ url: category.imageUrl, alt: category.name }] : undefined,
    },
  };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  if ((await getCategoryDetails(slug)).missing) notFound();

  return (
    <WithHomeLayout>
      <View />
    </WithHomeLayout>
  );
}
