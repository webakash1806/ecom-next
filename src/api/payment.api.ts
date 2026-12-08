import type {
  InitiatePaymentPayload,
  PaymentBankDetailType,
  VerifyPaymentPayload,
} from '@/types/payment.types';
import {
  initiatePaymentPayloadSchema,
  initiatePaymentResponseSchema,
  orderTransactionsResponseSchema,
  paymentBankDetailsResponseSchema,
  paymentGatewayConfigsResponseSchema,
  verifyPaymentPayloadSchema,
  verifyPaymentResponseSchema,
} from '@/types/payment.types';

import type { BaseQueryConfig } from './base.query';

const PAYMENT_BASE_PATH = '/payment';

export const buildGetPaymentGatewaysRequest = (): BaseQueryConfig => {
  return {
    url: `${PAYMENT_BASE_PATH}/gateways`,
    method: 'GET',
    schema: paymentGatewayConfigsResponseSchema,
    responseLabel: 'payment gateways response',
  };
};

export const buildGetPaymentBankDetailsRequest = (type: PaymentBankDetailType): BaseQueryConfig => {
  return {
    url: `${PAYMENT_BASE_PATH}/bank-details`,
    method: 'GET',
    params: { type },
    schema: paymentBankDetailsResponseSchema,
    responseLabel: 'payment bank details response',
  };
};

export const buildInitiatePaymentRequest = (payload: InitiatePaymentPayload): BaseQueryConfig => {
  return {
    url: `${PAYMENT_BASE_PATH}/initiate`,
    method: 'POST',
    data: initiatePaymentPayloadSchema.parse(payload),
    schema: initiatePaymentResponseSchema,
    responseLabel: 'initiate payment response',
  };
};

export const buildVerifyPaymentRequest = (payload: VerifyPaymentPayload): BaseQueryConfig => {
  return {
    url: `${PAYMENT_BASE_PATH}/verify`,
    method: 'POST',
    data: verifyPaymentPayloadSchema.parse(payload),
    schema: verifyPaymentResponseSchema,
    responseLabel: 'verify payment response',
  };
};

export const buildGetOrderTransactionsRequest = (orderId: number): BaseQueryConfig => {
  return {
    url: `${PAYMENT_BASE_PATH}/transaction/${orderId}`,
    method: 'GET',
    schema: orderTransactionsResponseSchema,
    responseLabel: 'order transactions response',
  };
};
