import {
  useCreateGuestSupportTicketMutation as useCreateGuestSupportTicketMutationBase,
  useCreateSupportTicketMutation as useCreateSupportTicketMutationBase,
  useGetMySupportTicketByIdQuery,
  useGetMySupportTicketsQuery,
} from '@/store/api/supportApi';
import type {
  CreateGuestSupportTicketPayload,
  CreateSupportTicketPayload,
  GetMySupportTicketsQuery,
  SupportTicketDetail,
} from '@/types/support.types';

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

export const useMySupportTicketsQuery = (
  params: GetMySupportTicketsQuery = {},
  enabled: boolean = true
) => {
  return useGetMySupportTicketsQuery(params, {
    skip: !enabled,
  });
};

export const useMySupportTicketByIdQuery = (ticketId?: number, enabled: boolean = true) => {
  return useGetMySupportTicketByIdQuery(ticketId ?? 0, {
    skip: !enabled || !ticketId,
  });
};

export const useCreateSupportTicketMutation = () => {
  const [trigger, state] = useCreateSupportTicketMutationBase();
  return adaptMutationResult<CreateSupportTicketPayload, SupportTicketDetail>(trigger, state);
};

export const useCreateGuestSupportTicketMutation = () => {
  const [trigger, state] = useCreateGuestSupportTicketMutationBase();
  return adaptMutationResult<CreateGuestSupportTicketPayload, SupportTicketDetail>(trigger, state);
};
