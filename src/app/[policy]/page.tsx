import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { WithHomeLayout } from '@/app/_shell/RouteFallback';
import { getPolicyPageMeta, getPolicyPagePath, isPolicyPageSlug } from '@/helpers/policy.helpers';
import { policyPageSlugValues } from '@/types/settings.types';
import View from '@/views/PolicyPage';

// Policy pages live at the top level (/privacy-policy, /return-policy, ...).
// Any other single-segment URL is a 404, as in the Vite client.
type Props = { params: Promise<{ policy: string }> };

export const dynamicParams = false;

export const generateStaticParams = () => policyPageSlugValues.map((policy) => ({ policy }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { policy } = await params;
  if (!isPolicyPageSlug(policy)) return {};
  const meta = getPolicyPageMeta(policy);
  return { title: meta.title, description: meta.summary, alternates: { canonical: getPolicyPagePath(policy) } };
}

export default async function Page({ params }: Props) {
  const { policy } = await params;
  if (!isPolicyPageSlug(policy)) notFound();

  return (
    <WithHomeLayout>
      <View slug={policy} />
    </WithHomeLayout>
  );
}
