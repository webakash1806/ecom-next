import {
  buildGetOrderTransactionsRequest,
  buildGetPaymentBankDetailsRequest,
  buildGetPaymentGatewaysRequest,
  buildInitiatePaymentRequest,
  buildVerifyPaymentRequest,
} from '@/api/payment.api';
import type {
  InitiatePaymentPayload,
  InitiatePaymentResponse,
  PaymentBankDetailType,
  PaymentBankDetails,
  PaymentGatewayConfig,
  PaymentTransaction,
  VerifyPaymentPayload,
  VerifyPaymentResponse,
} from '@/types/payment.types';

import { appApi } from './appApi';

export const paymentApi = appApi.injectEndpoints({
  endpoints: (builder) => ({
    getPaymentGateways: builder.query<PaymentGatewayConfig[], void>({
      query: () => buildGetPaymentGatewaysRequest(),
      providesTags: ['Payments'],
    }),
    getPaymentBankDetails: builder.query<PaymentBankDetails | null, PaymentBankDetailType>({
      query: (type) => buildGetPaymentBankDetailsRequest(type),
      providesTags: ['Payments'],
    }),
    getTransactionsByOrder: builder.query<PaymentTransaction[], number>({
      query: (orderId) => buildGetOrderTransactionsRequest(orderId),
      providesTags: (_result, _error, orderId) => [{ type: 'Payments', id: `order-${orderId}` }],
    }),
    initiatePayment: builder.mutation<InitiatePaymentResponse, InitiatePaymentPayload>({
      query: buildInitiatePaymentRequest,
      invalidatesTags: ['Payments'],
    }),
    verifyPayment: builder.mutation<VerifyPaymentResponse, VerifyPaymentPayload>({
      query: buildVerifyPaymentRequest,
      invalidatesTags: ['Payments', 'Orders'],
    }),
  }),
});

export const {
  useGetPaymentBankDetailsQuery,
  useGetPaymentGatewaysQuery,
  useGetTransactionsByOrderQuery,
  useInitiatePaymentMutation,
  useVerifyPaymentMutation,
} = paymentApi;
