import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import HomeLayout from '@/Layout/HomeLayout';
import { getPolicyContent } from '@/app/_seo/site';
import { getPolicyPageMeta, getPolicyPagePath, getPolicySlugByPath } from '@/helpers/policy.helpers';
import { policyPageSlugValues } from '@/types/settings.types';
import View from '@/views/PolicyPage';

// Policy pages live at the top level (/privacy-policy/, /returns-policy/, ...).
// Any other single-segment URL is a 404, as in the Vite client.
type Props = { params: Promise<{ policy: string }> };

export const dynamicParams = false;

export const generateStaticParams = () => 
  policyPageSlugValues.map((slug) => ({ policy: getPolicyPagePath(slug).slice(1) }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { policy } = await params;
  const slug = getPolicySlugByPath(`/${policy}`);
  if (!slug) return {};
  const meta = getPolicyPageMeta(slug);
  return { title: meta.title, description: meta.summary, alternates: { canonical: getPolicyPagePath(slug) } };
}

export default async function Page({ params }: Props) {
  const { policy } = await params;
  const slug = getPolicySlugByPath(`/${policy}`);
  if (!slug) notFound();
  const serverContent = await getPolicyContent(slug);

  return (
    <HomeLayout>
      <View slug={slug} serverContent={serverContent} />
    </HomeLayout>
  );
}
