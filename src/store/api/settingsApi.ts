import {
  buildGetMarqueeTextsRequest,
  buildGetPolicyPageRequest,
  buildGetSiteSettingsRequest,
} from '@/api/settings.api';
import type {
  MarqueeTextsResponse,
  PolicyPage,
  PolicyPageSlug,
  PublicSiteSettings,
} from '@/types/settings.types';

import { appApi } from './appApi';

export const settingsApi = appApi.injectEndpoints({
  endpoints: (builder) => ({
    getSiteSettings: builder.query<PublicSiteSettings, void>({
      query: () => buildGetSiteSettingsRequest(),
      providesTags: ['Settings'],
    }),
    getPolicyPage: builder.query<PolicyPage, PolicyPageSlug>({
      query: (slug) => buildGetPolicyPageRequest(slug),
      providesTags: (_result, _error, slug) => [{ type: 'Settings', id: `policy-${slug}` }],
    }),
    getMarqueeTexts: builder.query<MarqueeTextsResponse, void>({
      query: () => buildGetMarqueeTextsRequest(),
      providesTags: [{ type: 'Settings', id: 'marquee-texts' }],
    }),
  }),
});

export const { useGetSiteSettingsQuery, useGetPolicyPageQuery, useGetMarqueeTextsQuery } =
  settingsApi;
