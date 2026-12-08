import { z } from 'zod';

export const authUserSchema = z
  .object({
    id: z.number().int().positive().optional(),
    // Migrated and social-login accounts can have empty names or no phone/email.
    // Those are collected right after login, so they must not fail the parse.
    firstName: z.string().trim().nullish(),
    lastName: z.string().trim().nullish(),
    name: z.string().trim().nullish(),
    email: z.string().trim().toLowerCase().nullish(),
    countryCode: z.string().trim().nullish(),
    phoneNumber: z.union([z.string().trim(), z.number().int().positive()]).nullish(),
    role: z.string().trim().min(1).optional(),
    userType: z.string().trim().min(1).optional(),
    preferredCurrency: z.string().trim().nullish(),
    isEmailVerified: z.boolean().optional(),
    isPhoneVerified: z.boolean().optional(),
  })
  .passthrough();

export const authUserResponseSchema = authUserSchema.extend({
  id: z.number().int().positive(),
});

export const authSessionResponseSchema = z.object({
  user: authUserResponseSchema,
});

export type AuthUser = z.infer<typeof authUserSchema>;
export type AuthSessionResponse = z.infer<typeof authSessionResponseSchema>;
