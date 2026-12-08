import { usePlaceOrderMutation as usePlaceOrderMutationBase } from '@/store/api/orderApi';
import {
  useInitiatePaymentMutation as useInitiatePaymentMutationBase,
  useVerifyPaymentMutation as useVerifyPaymentMutationBase,
} from '@/store/api/paymentApi';
import type { OrderDetail, PlaceOrderPayload } from '@/types/order.types';
import type {
  InitiatePaymentPayload,
  InitiatePaymentResponse,
  VerifyPaymentPayload,
  VerifyPaymentResponse,
} from '@/types/payment.types';

const adaptMutationResult = <TArg, TResult>(
  trigger: (arg: TArg) => { unwrap: () => Promise<TResult> },
  state: {
    data?: TResult;
    error?: unknown;
    isError: boolean;
    isLoading: boolean;
    isSuccess: boolean;
    isUninitialized: boolean;
    originalArgs?: TArg;
    reset: () => void;
  }
) => {
  return {
    ...state,
    isPending: state.isLoading,
    mutateAsync: (arg: TArg) => trigger(arg).unwrap(),
    variables: state.originalArgs,
  };
};

export const usePlaceOrderMutation = () => {
  const [trigger, state] = usePlaceOrderMutationBase();
  return adaptMutationResult<PlaceOrderPayload, OrderDetail>(trigger, state);
};

export const useInitiatePaymentMutation = () => {
  const [trigger, state] = useInitiatePaymentMutationBase();
  return adaptMutationResult<InitiatePaymentPayload, InitiatePaymentResponse>(trigger, state);
};

export const useVerifyPaymentMutation = () => {
  const [trigger, state] = useVerifyPaymentMutationBase();
  return adaptMutationResult<VerifyPaymentPayload, VerifyPaymentResponse>(trigger, state);
};
