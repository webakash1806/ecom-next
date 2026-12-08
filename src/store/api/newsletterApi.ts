import { buildSubscribeNewsletterRequest } from '@/api/newsletter.api';
import type { NewsletterSubscribePayload, NewsletterSubscriber } from '@/types/newsletter.types';

import { appApi } from './appApi';

export const newsletterApi = appApi.injectEndpoints({
  endpoints: (builder) => ({
    subscribeNewsletter: builder.mutation<NewsletterSubscriber, NewsletterSubscribePayload>({
      query: buildSubscribeNewsletterRequest,
      invalidatesTags: ['Newsletter'],
    }),
  }),
});

export const { useSubscribeNewsletterMutation } = newsletterApi;
