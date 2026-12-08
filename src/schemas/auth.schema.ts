import { z } from 'zod';

import { isValidFullPhoneNumber } from '@/helpers/contact.helpers';

const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, 'Email is required')
  .email('Invalid email address');
const fullPhoneNumberField = z
  .string()
  .trim()
  .min(1, 'Phone number is required')
  .refine((value) => isValidFullPhoneNumber(value), 'Enter a valid phone number');

export const registerSchema = z.object({
  firstName: z.string().min(1, 'First name is required').max(50, 'Max 50 characters'),
  lastName: z.string().min(1, 'Last name is required').max(50, 'Max 50 characters'),
  email: emailField,
  fullPhoneNumber: fullPhoneNumberField,
  userType: z.enum(['endUser', 'serviceEngineer', 'dealer', 'distributor']),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[a-zA-Z]/, 'Password must include at least 1 letter')
    .regex(/\d/, 'Password must include at least 1 number'),
});

export const loginSchema = z.discriminatedUnion('loginMode', [
  z.object({
    loginMode: z.literal('email-password'),
    email: emailField,
    password: z.string().min(1, 'Password is required'),
  }),
  z.object({
    loginMode: z.literal('phone-password'),
    fullPhoneNumber: fullPhoneNumberField,
    password: z.string().min(1, 'Password is required'),
  }),
  z.object({
    loginMode: z.literal('email-otp'),
    email: emailField,
    otp: z.number().int().min(100000, 'Must be 6 digits').max(999999, 'Must be 6 digits'),
  }),
  z.object({
    loginMode: z.literal('phone-otp'),
    fullPhoneNumber: fullPhoneNumberField,
    otp: z.number().int().min(100000, 'Must be 6 digits').max(999999, 'Must be 6 digits'),
  }),
  z.object({
    loginMode: z.literal('google'),
    googleCode: z.string().min(1, 'Google code is required'),
  }),
  z.object({
    loginMode: z.literal('apple'),
    appleCode: z.string().min(1, 'Apple code is required'),
  }),
  z.object({
    loginMode: z.literal('facebook'),
    facebookCode: z.string().min(1, 'Facebook code is required'),
  }),
]);

export const sendOtpSchema = z.discriminatedUnion('otpMode', [
  z.object({
    otpMode: z.literal('email'),
    email: emailField,
  }),
  z.object({
    otpMode: z.literal('phone'),
    fullPhoneNumber: fullPhoneNumberField,
  }),
]);

export const forgotPasswordSchema = z.object({
  email: emailField,
});

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[a-zA-Z]/, 'Password must include at least 1 letter')
      .regex(/\d/, 'Password must include at least 1 number'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
  });

export type RegisterSchema = z.infer<typeof registerSchema>;
export type LoginSchema = z.infer<typeof loginSchema>;
export type SendOtpSchema = z.infer<typeof sendOtpSchema>;
export type ForgotPasswordSchema = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordSchema = z.infer<typeof resetPasswordSchema>;
