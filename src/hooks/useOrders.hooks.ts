import {
  useCancelMyOrderMutation as useCancelMyOrderMutationBase,
  useCreateOrderActionRequestMutation as useCreateOrderActionRequestMutationBase,
  useGetMyActionRequestsQuery,
  useGetMyOrderByIdQuery,
  useGetMyOrderTrackingQuery,
  useGetMyOrdersQuery,
} from '@/store/api/orderApi';
import type {
  CreateOrderActionRequestRequestArg,
  GetMyActionRequestsQuery,
  GetMyOrdersQuery,
  OrderActionRequest,
} from '@/types/order.types';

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

export const useMyOrdersQuery = (params: GetMyOrdersQuery = {}, enabled: boolean = true) => {
  return useGetMyOrdersQuery(params, {
    skip: !enabled,
  });
};

export const useMyActionRequestsQuery = (
  params: GetMyActionRequestsQuery = {},
  enabled: boolean = true
) => {
  return useGetMyActionRequestsQuery(params, {
    skip: !enabled,
  });
};

export const useMyOrderByIdQuery = (orderId?: number, enabled: boolean = true) => {
  return useGetMyOrderByIdQuery(orderId ?? 0, {
    skip: !enabled || !orderId,
  });
};

export const useMyOrderTrackingQuery = (orderId?: number, enabled: boolean = true) => {
  return useGetMyOrderTrackingQuery(orderId ?? 0, {
    skip: !enabled || !orderId,
  });
};

export const useCancelMyOrderMutation = () => {
  const [trigger, state] = useCancelMyOrderMutationBase();
  return adaptMutationResult<number, OrderActionRequest>(trigger, state);
};

export const useCreateOrderActionRequestMutation = () => {
  const [trigger, state] = useCreateOrderActionRequestMutationBase();
  return adaptMutationResult<CreateOrderActionRequestRequestArg, OrderActionRequest>(
    trigger,
    state
  );
};
