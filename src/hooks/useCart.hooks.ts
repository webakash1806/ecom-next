import {
  useAddCartItemMutation as useAddCartItemMutationBase,
  useApplyCartCouponMutation as useApplyCartCouponMutationBase,
  useClearCartMutation as useClearCartMutationBase,
  useGetCartQuery,
  useRemoveCartCouponMutation as useRemoveCartCouponMutationBase,
  useRemoveCartItemMutation as useRemoveCartItemMutationBase,
  useUpdateCartItemMutation as useUpdateCartItemMutationBase,
} from '@/store/api/cartApi';
import { useAppSelector } from '@/store/hooks';
import { selectCurrency } from '@/store/slices/currencySlice';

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

export const useCartQuery = (enabled: boolean = true, paymentMethod?: string) => {
  // Reactive, unlike the old localStorage read. That version never re-rendered on a
  // currency change, so `currencyKey` never varied and every currency shared a single
  // RTK Query cache entry - the key claimed to be currency-scoped but was not.
  const currencyKey = useAppSelector(selectCurrency);

  return useGetCartQuery(
    {
      currencyKey,
      paymentMethod,
    },
    {
      skip: !enabled,
    }
  );
};

export const useAddCartItemMutation = () => {
  const [trigger, state] = useAddCartItemMutationBase();
  return adaptMutationResult(trigger, state);
};

export const useUpdateCartItemMutation = () => {
  const [trigger, state] = useUpdateCartItemMutationBase();
  return adaptMutationResult(trigger, state);
};

export const useRemoveCartItemMutation = () => {
  const [trigger, state] = useRemoveCartItemMutationBase();
  return adaptMutationResult(trigger, state);
};

export const useClearCartMutation = () => {
  const [trigger, state] = useClearCartMutationBase();
  return adaptMutationResult(trigger, state);
};

export const useApplyCartCouponMutation = () => {
  const [trigger, state] = useApplyCartCouponMutationBase();
  return adaptMutationResult(trigger, state);
};

export const useRemoveCartCouponMutation = () => {
  const [trigger, state] = useRemoveCartCouponMutationBase();
  return adaptMutationResult(trigger, state);
};
