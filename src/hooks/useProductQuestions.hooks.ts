import {
  useCreateProductQuestionMutation as useCreateProductQuestionMutationBase,
  useGetMyProductQuestionsQuery,
  useGetProductQuestionsQuery,
} from '@/store/api/productQuestionsApi';
import type {
  CreateProductQuestionPayload,
  CreateProductQuestionResponse,
  MyProductQuestionListResponse,
  ProductQuestionListResponse,
  ProductQuestionsQuery,
} from '@/types/productQuestions.types';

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

export const useProductQuestionsQuery = (
  productIdOrSlug?: string,
  params: ProductQuestionsQuery = {},
  enabled: boolean = true
) => {
  return useGetProductQuestionsQuery(
    {
      productIdOrSlug: productIdOrSlug ?? '',
      ...params,
    },
    {
      skip: !enabled || !productIdOrSlug,
    }
  );
};

export const useMyProductQuestionsQuery = (
  params: ProductQuestionsQuery = {},
  enabled: boolean = true
) => {
  return useGetMyProductQuestionsQuery(params, {
    skip: !enabled,
  });
};

export const useCreateProductQuestionMutation = () => {
  const [trigger, state] = useCreateProductQuestionMutationBase();
  return adaptMutationResult<CreateProductQuestionPayload, CreateProductQuestionResponse>(
    trigger,
    state
  );
};

export type { MyProductQuestionListResponse, ProductQuestionListResponse };
