import { useGetPolicyPageQuery } from '@/store/api/settingsApi';
import type { PolicyPageSlug } from '@/types/settings.types';

export const usePolicyPageQuery = (slug?: PolicyPageSlug, enabled: boolean = true) => {
  return useGetPolicyPageQuery(slug ?? 'legal-pages', {
    skip: !enabled || !slug,
  });
};
