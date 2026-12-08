import {
  useGetPaymentBankDetailsQuery,
  useGetPaymentGatewaysQuery,
  useGetTransactionsByOrderQuery,
} from '@/store/api/paymentApi';
import type { PaymentBankDetailType } from '@/types/payment.types';

export const usePaymentGatewaysQuery = (enabled: boolean = true) => {
  return useGetPaymentGatewaysQuery(undefined, {
    skip: !enabled,
  });
};

export const usePaymentBankDetailsQuery = (
  bankDetailsType: PaymentBankDetailType,
  enabled: boolean = true
) => {
  return useGetPaymentBankDetailsQuery(bankDetailsType, {
    skip: !enabled,
  });
};

export const useOrderTransactionsQuery = (orderId?: number, enabled: boolean = true) => {
  return useGetTransactionsByOrderQuery(orderId ?? 0, {
    skip: !enabled || !orderId,
  });
};
