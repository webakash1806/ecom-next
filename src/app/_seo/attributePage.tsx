import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import HomeLayout from '@/Layout/HomeLayout';
import { JsonLd } from '@/app/_seo/JsonLd';
import {
  type SearchParams,
  getAttributePage,
  getBreadcrumbJsonLd,
  getShopProducts,
} from '@/app/_seo/site';
import { getAttributePageText } from '@/app/_seo/attributePageText';
import { type AttributePageType, getAttributePagePath } from '@/helpers/catalog.helpers';
import View from '@/views/Shop';

type Props = { params: Promise<{ slug: string }>; searchParams: SearchParams };

/** The old site's list pages: /compatible-model/x/, /product-code/x/ and /compatible-brand/x/. */
export const createAttributePage = (type: AttributePageType) => {
  const load = async (params: Props['params']) => {
    const slug = decodeURIComponent((await params).slug);
    const { data, missing } = await getAttributePage(type, slug);
    if (missing) notFound();
    return { ...data, slug, name: data?.name ?? slug };
  };

  return {
    generateMetadata: async ({ params }: Props): Promise<Metadata> => {
      const page = await load(params);
      const path = getAttributePagePath(type, page.slug);
      const { title, description } = getAttributePageText(type, page);

      return {
        title,
        description,
        alternates: { canonical: path },
        openGraph: { title, description, url: path },
      };
    },
    Page: async ({ params, searchParams }: Props) => {
      const { slug, name } = await load(params);
      const fixedFilter = { attribute: type, term: slug, title: name };
      const serverProducts = await getShopProducts(searchParams, fixedFilter);

      return (
        <>
          <JsonLd data={getBreadcrumbJsonLd([{ name, path: getAttributePagePath(type, slug) }])} />
          <HomeLayout>
            <View fixedFilter={fixedFilter} serverProducts={serverProducts} />
          </HomeLayout>
        </>
      );
    },
  };
};
