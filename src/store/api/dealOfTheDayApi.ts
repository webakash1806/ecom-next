import { buildGetActiveDealsRequest } from '@/api/dealOfTheDay.api';
import type { DealOfTheDayList } from '@/types/dealOfTheDay.types';

import { appApi } from './appApi';

export const dealOfTheDayApi = appApi.injectEndpoints({
  endpoints: (builder) => ({
    getActiveDeals: builder.query<DealOfTheDayList, void>({
      query: () => buildGetActiveDealsRequest(),
      providesTags: ['Catalog'],
    }),
  }),
});

export const { useGetActiveDealsQuery } = dealOfTheDayApi;
