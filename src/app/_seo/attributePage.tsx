import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { WithHomeLayout } from '@/app/_shell/RouteFallback';
import { getAttributePage } from '@/app/_seo/site';
import { type AttributePageType, getAttributePagePath } from '@/helpers/catalog.helpers';
import View from '@/views/Shop';

type Props = { params: Promise<{ slug: string }> };

/** The old site's list pages: /compatible-model/x/, /product-code/x/ and /compatible-brand/x/. */
export const createAttributePage = (type: AttributePageType) => {
  const load = async (params: Props['params']) => {
    const slug = decodeURIComponent((await params).slug);
    const { data, missing } = await getAttributePage(type, slug);
    if (missing) notFound();
    return { slug, name: data?.name ?? slug };
  };

  return {
    generateMetadata: async ({ params }: Props): Promise<Metadata> => {
      const { slug, name } = await load(params);
      const path = getAttributePagePath(type, slug);
      const description = `Shop printers, spares, ink and toner for ${name} online at the best prices.`;

      return {
        title: name,
        description,
        alternates: { canonical: path },
        openGraph: { title: name, description, url: path },
      };
    },
    Page: async ({ params }: Props) => {
      const { slug, name } = await load(params);

      return (
        <WithHomeLayout>
          <View fixedFilter={{ attribute: type, term: slug, title: name }} />
        </WithHomeLayout>
      );
    },
  };
};
