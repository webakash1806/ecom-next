import { buildCalculateShippingRequest } from '@/api/shipping.api';
import type { CalculateShippingPayload, CalculateShippingResponse } from '@/types/shipping.types';

import { appApi } from './appApi';

export const shippingApi = appApi.injectEndpoints({
  endpoints: (builder) => ({
    calculateShipping: builder.mutation<CalculateShippingResponse, CalculateShippingPayload>({
      query: buildCalculateShippingRequest,
    }),
  }),
});

export const { useCalculateShippingMutation } = shippingApi;
