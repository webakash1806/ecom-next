import { useCalculateShippingMutation as useCalculateShippingMutationBase } from '@/store/api/shippingApi';
import type { CalculateShippingPayload, CalculateShippingResponse } from '@/types/shipping.types';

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

export const useCalculateShippingMutation = () => {
  const [trigger, state] = useCalculateShippingMutationBase();
  return adaptMutationResult<CalculateShippingPayload, CalculateShippingResponse>(trigger, state);
};
