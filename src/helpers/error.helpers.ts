import type { ApiErrorResponse } from '@/types/api.types';

type HttpLikeError = Error & {
  code?: string;
  isAxiosError?: boolean;
  request?: unknown;
  response?: {
    status?: number;
    data?: ApiErrorResponse | string;
  };
};

type RtkQueryError = {
  status?: number | string;
  data?: ApiErrorResponse | string;
  error?: string;
  message?: string;
};

export class ApiError extends Error {
  statusCode?: number;
  details?: unknown;

  constructor(message: string, statusCode?: number, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.details = details;
  }
}

export class ValidationError extends Error {
  errors?: Record<string, string[]>;

  constructor(message: string, errors?: Record<string, string[]>) {
    super(message);
    this.name = 'ValidationError';
    this.errors = errors;
  }
}

export class NetworkError extends Error {
  constructor(message: string = 'Network connection failed') {
    super(message);
    this.name = 'NetworkError';
  }
}

export const getErrorMessage = (error: unknown): string => {
  if (typeof error === 'string') return error;
  if (error instanceof Error) return error.message;
  return 'Something went wrong';
};

const unwrapNestedError = (error: unknown): unknown => {
  if (typeof error === 'object' && error !== null && 'error' in error) {
    return (error as { error: unknown }).error;
  }

  return error;
};

const isRtkQueryError = (error: unknown): error is RtkQueryError => {
  return error !== null && typeof error === 'object' && 'status' in error;
};

export const handleApiError = (error: unknown): ApiError | ValidationError | NetworkError => {
  const resolvedError = unwrapNestedError(error);

  if (
    resolvedError instanceof ApiError ||
    resolvedError instanceof ValidationError ||
    resolvedError instanceof NetworkError
  ) {
    return resolvedError;
  }

  if (isRtkQueryError(resolvedError)) {
    const status = typeof resolvedError.status === 'number' ? resolvedError.status : undefined;
    const payload = resolvedError.data;
    const payloadMessage = typeof payload === 'string' ? payload : payload?.message;

    if (resolvedError.status === 'FETCH_ERROR') {
      return new NetworkError(
        resolvedError.message || resolvedError.error || 'Network connection failed'
      );
    }

    if (status === 400 && typeof payload === 'object' && payload?.errors) {
      return new ValidationError(
        payloadMessage || resolvedError.message || 'Validation failed',
        payload.errors
      );
    }

    if (status) {
      return new ApiError(
        payloadMessage || resolvedError.message || 'Request failed',
        status,
        payload
      );
    }

    return new ApiError(
      payloadMessage || resolvedError.message || resolvedError.error || 'Request failed',
      undefined,
      payload
    );
  }

  if (resolvedError instanceof TypeError) {
    return new NetworkError(resolvedError.message);
  }

  if (resolvedError instanceof Error) {
    const maybeHttpError = resolvedError as HttpLikeError;
    const status = maybeHttpError.response?.status;
    const payload = maybeHttpError.response?.data;
    const payloadMessage = typeof payload === 'string' ? payload : payload?.message;
    const isNetworkFailure =
      maybeHttpError.isAxiosError &&
      !maybeHttpError.response &&
      (maybeHttpError.code === 'ERR_NETWORK' || !!maybeHttpError.request);

    if (isNetworkFailure) {
      return new NetworkError('Network connection failed');
    }

    if (status === 400 && typeof payload === 'object' && payload?.errors) {
      return new ValidationError(payload.message || 'Validation failed', payload.errors);
    }

    if (status) {
      return new ApiError(payloadMessage || resolvedError.message, status, payload);
    }

    return new ApiError(resolvedError.message);
  }

  if (typeof resolvedError === 'object' && resolvedError !== null && 'message' in resolvedError) {
    const message = String((resolvedError as { message?: unknown }).message || 'Unexpected error');
    return new ApiError(message, undefined, resolvedError);
  }

  return new ApiError('Unexpected error');
};

export const getApiErrorStatus = (error: unknown): number | undefined => {
  const resolvedError = unwrapNestedError(error);

  if (resolvedError instanceof ApiError) {
    return resolvedError.statusCode;
  }

  if (isRtkQueryError(resolvedError) && typeof resolvedError.status === 'number') {
    return resolvedError.status;
  }

  return (resolvedError as HttpLikeError | undefined)?.response?.status;
};

type AuthErrorContext =
  | 'currentUser'
  | 'login'
  | 'register'
  | 'sendLoginOtp'
  | 'forgotPassword'
  | 'resetPassword'
  | 'verifyEmail'
  | 'verifyPhone'
  | 'sendChangeEmailOtp'
  | 'verifyChangeEmail'
  | 'sendChangePhoneOtp'
  | 'verifyChangePhone'
  | 'resendEmailVerificationOtp'
  | 'resendPhoneVerificationOtp'
  | 'logout';

type AddressErrorContext = 'load' | 'create' | 'update' | 'delete';
export type AuthVerificationRequirement = 'email' | 'phone';

const AUTH_EMAIL_NOT_VERIFIED_MESSAGE = 'User email is not verified';
const AUTH_PHONE_NOT_VERIFIED_MESSAGE = 'User phone number is not verified';

export const getAuthVerificationRequirement = (
  error: unknown
): AuthVerificationRequirement | null => {
  const parsedError = handleApiError(error);

  if (!(parsedError instanceof ApiError) || parsedError.statusCode !== 403) {
    return null;
  }

  if (parsedError.message === AUTH_EMAIL_NOT_VERIFIED_MESSAGE) {
    return 'email';
  }

  if (parsedError.message === AUTH_PHONE_NOT_VERIFIED_MESSAGE) {
    return 'phone';
  }

  return null;
};

export const isAuthVerificationRequiredError = (error: unknown): boolean => {
  return getAuthVerificationRequirement(error) !== null;
};

export const getAuthErrorMessage = (context: AuthErrorContext, error: unknown): string => {
  const parsedError = handleApiError(error);
  const verificationRequirement = getAuthVerificationRequirement(error);

  if (parsedError instanceof ValidationError) {
    return parsedError.message;
  }

  if (parsedError instanceof NetworkError) {
    return 'Unable to reach the authentication server. Check your connection and try again.';
  }

  const status = parsedError.statusCode;

  if (context === 'currentUser' && (status === 401 || status === 403)) {
    if (verificationRequirement === 'email') {
      return 'Verify your email to continue.';
    }

    if (verificationRequirement === 'phone') {
      return 'Verify your phone number to continue.';
    }

    return 'Please sign in to continue.';
  }

  if (context === 'login') {
    if (status === 401) return 'Invalid credentials. Check your email, phone, password, or OTP.';
    if (verificationRequirement === 'email') return 'Verify your email to continue.';
    if (verificationRequirement === 'phone') return 'Verify your phone number to continue.';
    if (status === 403) return 'This account is not allowed to sign in here.';
    return parsedError.message || 'Unable to sign in right now.';
  }

  if (context === 'register') {
    return parsedError.message || 'Unable to create your account right now.';
  }

  if (context === 'sendLoginOtp') {
    if (status === 401) return 'No account matched the provided email or phone number.';
    return parsedError.message || 'Unable to send the login OTP right now.';
  }

  if (context === 'forgotPassword') {
    return parsedError.message || 'Unable to send the reset password email right now.';
  }

  if (context === 'resetPassword') {
    if (status === 401) return 'This reset link is invalid or expired.';
    return parsedError.message || 'Unable to reset your password right now.';
  }

  if (context === 'verifyEmail') {
    if (status === 401) return 'Email verification failed. Check the OTP and try again.';
    return parsedError.message || 'Unable to verify your email right now.';
  }

  if (context === 'verifyPhone') {
    if (status === 401) return 'Phone verification failed. Check the OTP and try again.';
    return parsedError.message || 'Unable to verify your phone number right now.';
  }

  if (context === 'sendChangeEmailOtp') {
    return parsedError.message || 'Unable to send OTP for email change right now.';
  }

  if (context === 'verifyChangeEmail') {
    if (status === 401) return 'Email change OTP is invalid. Please try again.';
    return parsedError.message || 'Unable to change email right now.';
  }

  if (context === 'sendChangePhoneOtp') {
    return parsedError.message || 'Unable to send OTP for phone change right now.';
  }

  if (context === 'verifyChangePhone') {
    if (status === 401) return 'Phone change OTP is invalid. Please try again.';
    return parsedError.message || 'Unable to change phone number right now.';
  }

  if (context === 'resendEmailVerificationOtp') {
    return parsedError.message || 'Unable to resend the email verification OTP right now.';
  }

  if (context === 'resendPhoneVerificationOtp') {
    return parsedError.message || 'Unable to resend the phone verification OTP right now.';
  }

  if (context === 'logout') {
    return parsedError.message || 'Unable to log out right now.';
  }

  return parsedError.message || 'Something went wrong';
};

export const getAddressErrorMessage = (context: AddressErrorContext, error: unknown): string => {
  const parsedError = handleApiError(error);

  if (parsedError instanceof ValidationError) {
    return parsedError.message;
  }

  if (parsedError instanceof NetworkError) {
    return 'Unable to reach the address service. Check your connection and try again.';
  }

  const status = parsedError.statusCode;
  const serverMessage =
    typeof parsedError.details === 'object' && parsedError.details !== null
      ? ((parsedError.details as { message?: string }).message ?? '')
      : '';

  if (context === 'load' && status === 404) {
    return 'Address endpoint returned 404. Verify API base URL points to `/v1` and backend is updated.';
  }

  if ((context === 'create' || context === 'update' || context === 'delete') && status === 404) {
    return 'Address request returned 404. Verify API base URL points to `/v1` and backend is updated.';
  }

  if (
    (context === 'update' || context === 'delete') &&
    status === 400 &&
    /addressid/i.test(serverMessage)
  ) {
    return 'Address update/delete failed because the backend rejected the addressId route parameter.';
  }

  if (context === 'create') {
    return parsedError.message || 'Unable to save the address right now.';
  }

  if (context === 'update') {
    return parsedError.message || 'Unable to update the address right now.';
  }

  if (context === 'delete') {
    return parsedError.message || 'Unable to delete the address right now.';
  }

  return parsedError.message || 'Unable to load addresses right now.';
};

export const logError = (error: unknown, context?: string): void => {
  const label = context ? `Error in ${context}` : 'Error';
  console.error(label, error);
};
