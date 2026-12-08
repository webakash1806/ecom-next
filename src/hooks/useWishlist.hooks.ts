import {
  useGetWishlistQuery,
  useToggleWishlistMutation as useToggleWishlistMutationBase,
} from '@/store/api/wishlistApi';
import type {
  ToggleWishlistPayload,
  WishlistQueryParams,
  WishlistToggleResult,
} from '@/types/wishlist.types';

const WISHLIST_LOOKUP_LIMIT = 100;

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

export const useWishlistQuery = (params: WishlistQueryParams = {}, enabled: boolean = true) => {
  return useGetWishlistQuery(params, {
    skip: !enabled,
  });
};

export const useWishlistProductState = (productId?: number, enabled: boolean = true) => {
  const query = useWishlistQuery(
    { page: 1, limit: WISHLIST_LOOKUP_LIMIT },
    enabled && Boolean(productId)
  );
  const wishlistData = query.data;
  const isWishlisted = Boolean(
    productId && wishlistData?.results.some((item) => item.productId === productId)
  );
  const isLookupComplete = wishlistData
    ? isWishlisted || wishlistData.totalResults <= wishlistData.results.length
    : false;

  return {
    ...query,
    isWishlisted,
    isLookupComplete,
  };
};

export const useToggleWishlistMutation = () => {
  const [trigger, state] = useToggleWishlistMutationBase();
  return adaptMutationResult<ToggleWishlistPayload, WishlistToggleResult>(trigger, state);
};
