import {
  useDeleteMyDetailsMutation as useDeleteMyDetailsMutationBase,
  useUpdateMyDetailsMutation as useUpdateMyDetailsMutationBase,
} from '@/store/api/userApi';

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

export const useUpdateMyDetailsMutation = () => {
  const [trigger, state] = useUpdateMyDetailsMutationBase();
  return adaptMutationResult(trigger, state);
};

export const useDeleteMyDetailsMutation = () => {
  const [trigger, state] = useDeleteMyDetailsMutationBase();
  return adaptMutationResult(trigger, state);
};
