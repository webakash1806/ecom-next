import {
  type CalculateShippingPayload,
  calculateShippingPayloadSchema,
  calculateShippingResponseSchema,
} from '@/types/shipping.types';

import type { BaseQueryConfig } from './base.query';

const SHIPPING_BASE_PATH = '/shipping';

export const buildCalculateShippingRequest = (
  payload: CalculateShippingPayload
): BaseQueryConfig => {
  return {
    url: `${SHIPPING_BASE_PATH}/calculate`,
    method: 'POST',
    data: calculateShippingPayloadSchema.parse(payload),
    schema: calculateShippingResponseSchema,
    responseLabel: 'calculate shipping response',
  };
};
