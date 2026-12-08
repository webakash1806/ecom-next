import type { ResetPasswordRequestArg } from '@/api/auth.api';
import {
  useForgotPasswordMutation as useForgotPasswordMutationBase,
  useGetCurrentUserQuery,
  useLoginMutation as useLoginMutationBase,
  useLogoutMutation as useLogoutMutationBase,
  useRegisterMutation as useRegisterMutationBase,
  useResendEmailVerificationOtpMutation as useResendEmailVerificationOtpMutationBase,
  useResendPhoneVerificationOtpMutation as useResendPhoneVerificationOtpMutationBase,
  useResetPasswordMutation as useResetPasswordMutationBase,
  useSendChangeEmailOtpMutation as useSendChangeEmailOtpMutationBase,
  useSendChangePhoneOtpMutation as useSendChangePhoneOtpMutationBase,
  useSendLoginOtpMutation as useSendLoginOtpMutationBase,
  useVerifyChangeEmailMutation as useVerifyChangeEmailMutationBase,
  useVerifyChangePhoneMutation as useVerifyChangePhoneMutationBase,
  useVerifyEmailOtpMutation as useVerifyEmailOtpMutationBase,
  useVerifyPhoneOtpMutation as useVerifyPhoneOtpMutationBase,
} from '@/store/api/authApi';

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

export const useCurrentUserQuery = (enabled: boolean = true) => {
  const query = useGetCurrentUserQuery(undefined, {
    skip: !enabled,
  });

  return {
    ...query,
    isFetched: query.isSuccess || query.isError,
  };
};

export const useLoginMutation = () => {
  const [trigger, state] = useLoginMutationBase();
  return adaptMutationResult(trigger, state);
};

export const useRegisterMutation = () => {
  const [trigger, state] = useRegisterMutationBase();
  return adaptMutationResult(trigger, state);
};

export const useSendLoginOtpMutation = () => {
  const [trigger, state] = useSendLoginOtpMutationBase();
  return adaptMutationResult(trigger, state);
};

export const useForgotPasswordMutation = () => {
  const [trigger, state] = useForgotPasswordMutationBase();
  return adaptMutationResult(trigger, state);
};

export const useResetPasswordMutation = () => {
  const [trigger, state] = useResetPasswordMutationBase();
  return adaptMutationResult<ResetPasswordRequestArg, { message: string; otp?: string }>(
    trigger,
    state
  );
};

export const useResendEmailVerificationOtpMutation = () => {
  const [trigger, state] = useResendEmailVerificationOtpMutationBase();
  return adaptMutationResult(trigger, state);
};

export const useResendPhoneVerificationOtpMutation = () => {
  const [trigger, state] = useResendPhoneVerificationOtpMutationBase();
  return adaptMutationResult(trigger, state);
};

export const useVerifyEmailOtpMutation = () => {
  const [trigger, state] = useVerifyEmailOtpMutationBase();
  return adaptMutationResult(trigger, state);
};

export const useVerifyPhoneOtpMutation = () => {
  const [trigger, state] = useVerifyPhoneOtpMutationBase();
  return adaptMutationResult(trigger, state);
};

export const useSendChangeEmailOtpMutation = () => {
  const [trigger, state] = useSendChangeEmailOtpMutationBase();
  return adaptMutationResult(trigger, state);
};

export const useVerifyChangeEmailMutation = () => {
  const [trigger, state] = useVerifyChangeEmailMutationBase();
  return adaptMutationResult(trigger, state);
};

export const useSendChangePhoneOtpMutation = () => {
  const [trigger, state] = useSendChangePhoneOtpMutationBase();
  return adaptMutationResult(trigger, state);
};

export const useVerifyChangePhoneMutation = () => {
  const [trigger, state] = useVerifyChangePhoneMutationBase();
  return adaptMutationResult(trigger, state);
};

export const useLogoutMutation = () => {
  const [trigger, state] = useLogoutMutationBase();
  return adaptMutationResult(trigger, state);
};
