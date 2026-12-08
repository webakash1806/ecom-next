import { buildLookupLocationRequest } from '@/api/location.api';
import type { LocationLookupQuery, LocationLookupResult } from '@/types/location.types';

import { appApi } from './appApi';

export const locationApi = appApi.injectEndpoints({
  endpoints: (builder) => ({
    lookupLocation: builder.query<LocationLookupResult, LocationLookupQuery>({
      query: buildLookupLocationRequest,
    }),
  }),
});

export const { useLazyLookupLocationQuery } = locationApi;
