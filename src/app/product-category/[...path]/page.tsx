import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';

import HomeLayout from '@/Layout/HomeLayout';
import { JsonLd } from '@/app/_seo/JsonLd';
import {
  getBreadcrumbJsonLd,
  getCategoryDetails,
  getCategoryTrail,
  getSeoText,
  toCategoryCrumbs,
} from '@/app/_seo/site';
import { getCategoryPath } from '@/helpers/catalog.helpers';
import { categoryPageSchema } from '@/types/catalog.types';
import View from '@/views/CategoryDetail';

type Props = { params: Promise<{ path: string[] }> };

// The last part names the category; the parts before it are the old site's parents.
const getSlug = async (params: Props['params']) => decodeURIComponent((await params).path.at(-1) ?? '');

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const slug = await getSlug(params);
  const { data, missing } = await getCategoryDetails(slug);
  if (missing) notFound();
  const category = data?.category;
  if (!category) return { title: 'Category' };

  const { title, shareTitle, description } = getSeoText(
    category,
    category.description,
    `Shop ${category.name} online at the best prices.`
  );
  const path = getCategoryPath(category.slug);

  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: shareTitle,
      description,
      url: path,
      images: category.imageUrl ? [{ url: category.imageUrl, alt: category.name }] : undefined,
    },
  };
}

export default async function Page({ params }: Props) {
  const slug = await getSlug(params);
  const { data, missing } = await getCategoryDetails(slug);
  if (missing) notFound();

  const path = `/product-category/${(await params).path.join('/')}`;
  if (decodeURIComponent(path) !== decodeURIComponent(getCategoryPath(slug))) {
    permanentRedirect(`${getCategoryPath(slug)}/`);
  }

  const category = data?.category;
  const parents = category ? (await getCategoryTrail([category.id])).slice(0, -1) : [];

  const page = categoryPageSchema.safeParse(data).data;
  // Without subcategories of its own, the side list shows the ones next to it.
  const above = page?.subcategories.length === 0 ? parents.at(-1) : undefined;
  const abovePage = above
    ? categoryPageSchema.safeParse((await getCategoryDetails(above.slug)).data).data
    : undefined;
  const parent = abovePage && {
    category: abovePage.category,
    subcategories: abovePage.subcategories,
  };

  return (
    <>
      {category ? (
        <JsonLd
          data={getBreadcrumbJsonLd([
            { name: 'Categories', path: '/categories' },
            ...toCategoryCrumbs([...parents, category]),
          ])}
        />
      ) : null}
      <HomeLayout>
        <View slug={slug} serverPage={page} parents={parents} parent={parent} />
      </HomeLayout>
    </>
  );
}
