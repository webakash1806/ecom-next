import { parsePhoneNumberWithError } from 'libphonenumber-js';

import { apiMessageResponseSchema } from '@/schemas/api-response.schema';
import type {
  ForgotPasswordSchema,
  LoginSchema,
  RegisterSchema,
  ResetPasswordSchema,
  SendOtpSchema,
} from '@/schemas/auth.schema';
import { authSessionResponseSchema, authUserResponseSchema } from '@/types/auth.types';

import type { BaseQueryConfig } from './base.query';

const AUTH_BASE = '/auth';

const parsePhone = (fullPhone: string) => {
  try {
    const phoneNumber = parsePhoneNumberWithError(fullPhone);
    return {
      countryCode: `+${phoneNumber.countryCallingCode}`,
      phoneNumber: String(phoneNumber.nationalNumber),
    };
  } catch {
    throw new Error('Invalid phone number. Include country code, for example +91XXXXXXXXXX');
  }
};

const withAuthPath = (path: string) => `${AUTH_BASE}${path}`;

export interface ResetPasswordRequestArg {
  data: ResetPasswordSchema;
  token: string;
}

export interface ChangeEmailPayload {
  email: string;
}

export interface VerifyChangeEmailPayload extends ChangeEmailPayload {
  otp: number;
}

export interface ChangePhonePayload {
  fullPhoneNumber: string;
}

export interface VerifyChangePhonePayload extends ChangePhonePayload {
  otp: number;
}

export const buildRegisterRequest = (data: RegisterSchema): BaseQueryConfig => {
  const { fullPhoneNumber, ...rest } = data;
  const phoneDetails = parsePhone(fullPhoneNumber);

  return {
    url: withAuthPath('/register'),
    method: 'POST',
    data: {
      ...rest,
      ...phoneDetails,
    },
    schema: authSessionResponseSchema,
    responseLabel: 'auth register response',
  };
};

export const buildLoginRequest = (data: LoginSchema): BaseQueryConfig => {
  const { loginMode, ...payload } = data as LoginSchema & {
    fullPhoneNumber?: string;
    googleCode?: string;
    appleCode?: string;
    facebookCode?: string;
  };

  if (loginMode === 'google' && payload.googleCode) {
    return {
      url: withAuthPath('/login'),
      method: 'POST',
      data: {
        googleCode: payload.googleCode,
        password: 'google_auth_code',
      },
      schema: authSessionResponseSchema,
      responseLabel: 'auth login response',
    };
  }

  if (loginMode === 'apple' && payload.appleCode) {
    return {
      url: withAuthPath('/login'),
      method: 'POST',
      data: {
        appleCode: payload.appleCode,
        password: 'apple_auth_code',
      },
      schema: authSessionResponseSchema,
      responseLabel: 'auth login response',
    };
  }

  if (loginMode === 'facebook' && payload.facebookCode) {
    return {
      url: withAuthPath('/login'),
      method: 'POST',
      data: {
        facebookCode: payload.facebookCode,
        password: 'facebook_auth_code',
      },
      schema: authSessionResponseSchema,
      responseLabel: 'auth login response',
    };
  }

  if ('fullPhoneNumber' in payload && payload.fullPhoneNumber) {
    const { fullPhoneNumber, ...rest } = payload;
    const phoneDetails = parsePhone(fullPhoneNumber);
    return {
      url: withAuthPath('/login'),
      method: 'POST',
      data: {
        ...rest,
        ...phoneDetails,
      },
      schema: authSessionResponseSchema,
      responseLabel: 'auth login response',
    };
  }

  return {
    url: withAuthPath('/login'),
    method: 'POST',
    data: payload,
    schema: authSessionResponseSchema,
    responseLabel: 'auth login response',
  };
};

export const buildSendLoginOtpRequest = (data: SendOtpSchema): BaseQueryConfig => {
  if (data.otpMode === 'phone') {
    const phoneDetails = parsePhone(data.fullPhoneNumber);
    return {
      url: withAuthPath('/send-login-otp'),
      method: 'POST',
      data: phoneDetails,
      schema: apiMessageResponseSchema,
      responseLabel: 'send login otp response',
    };
  }

  return {
    url: withAuthPath('/send-login-otp'),
    method: 'POST',
    data: {
      email: data.email,
    },
    schema: apiMessageResponseSchema,
    responseLabel: 'send login otp response',
  };
};

export const buildForgotPasswordRequest = (data: ForgotPasswordSchema): BaseQueryConfig => {
  return {
    url: withAuthPath('/forgot-password'),
    method: 'POST',
    data,
    schema: apiMessageResponseSchema,
    responseLabel: 'forgot password response',
  };
};

export const buildResetPasswordRequest = ({
  data,
  token,
}: ResetPasswordRequestArg): BaseQueryConfig => {
  return {
    url: withAuthPath('/reset-password'),
    method: 'POST',
    data,
    params: { token },
    schema: apiMessageResponseSchema,
    responseLabel: 'reset password response',
  };
};

export const buildLogoutRequest = (): BaseQueryConfig => {
  return {
    url: withAuthPath('/logout'),
    method: 'GET',
    schema: apiMessageResponseSchema,
    responseLabel: 'logout response',
  };
};

export const buildCurrentUserRequest = (): BaseQueryConfig => {
  return {
    url: withAuthPath('/me'),
    method: 'GET',
    schema: authUserResponseSchema,
    responseLabel: 'current user response',
  };
};

export const buildResendEmailVerificationOtpRequest = (): BaseQueryConfig => {
  return {
    url: withAuthPath('/send-email-verification-otp'),
    method: 'GET',
    schema: apiMessageResponseSchema,
    responseLabel: 'resend email verification otp response',
  };
};

export const buildResendPhoneVerificationOtpRequest = (): BaseQueryConfig => {
  return {
    url: withAuthPath('/send-phone-verification-otp'),
    method: 'GET',
    schema: apiMessageResponseSchema,
    responseLabel: 'resend phone verification otp response',
  };
};

export const buildVerifyEmailOtpRequest = (otp: number): BaseQueryConfig => {
  return {
    url: withAuthPath('/verify-email'),
    method: 'POST',
    data: { otp },
    schema: apiMessageResponseSchema,
    responseLabel: 'verify email response',
  };
};

export const buildVerifyPhoneOtpRequest = (otp: number): BaseQueryConfig => {
  return {
    url: withAuthPath('/verify-phone'),
    method: 'POST',
    data: { otp },
    schema: apiMessageResponseSchema,
    responseLabel: 'verify phone response',
  };
};

export const buildSendChangeEmailOtpRequest = (data: ChangeEmailPayload): BaseQueryConfig => {
  return {
    url: withAuthPath('/change-email/send-otp'),
    method: 'POST',
    data: { email: data.email.trim().toLowerCase() },
    schema: apiMessageResponseSchema,
    responseLabel: 'send change email otp response',
  };
};

export const buildVerifyChangeEmailRequest = (data: VerifyChangeEmailPayload): BaseQueryConfig => {
  return {
    url: withAuthPath('/change-email/verify'),
    method: 'POST',
    data: { email: data.email.trim().toLowerCase(), otp: data.otp },
    schema: authSessionResponseSchema,
    responseLabel: 'verify change email response',
  };
};

export const buildSendChangePhoneOtpRequest = (data: ChangePhonePayload): BaseQueryConfig => {
  const phoneDetails = parsePhone(data.fullPhoneNumber);
  return {
    url: withAuthPath('/change-phone/send-otp'),
    method: 'POST',
    data: phoneDetails,
    schema: apiMessageResponseSchema,
    responseLabel: 'send change phone otp response',
  };
};

export const buildVerifyChangePhoneRequest = (data: VerifyChangePhonePayload): BaseQueryConfig => {
  const phoneDetails = parsePhone(data.fullPhoneNumber);
  return {
    url: withAuthPath('/change-phone/verify'),
    method: 'POST',
    data: { ...phoneDetails, otp: data.otp },
    schema: authSessionResponseSchema,
    responseLabel: 'verify change phone response',
  };
};
