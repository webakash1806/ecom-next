import { z } from 'zod';

export const policyPageSlugValues = [
  'legal-pages',
  'anti-counterfeit',
  'shipping-policy',
  'order-cancellation-policy',
  'return-policy',
  'terms-of-service',
  'privacy-policy',
] as const;

export const policyPageSlugSchema = z.enum(policyPageSlugValues);

export const policyPageSchema = z.object({
  slug: policyPageSlugSchema,
  content: z.string().nullable(),
  updatedAt: z.string().trim().min(1),
});

export const marqueeTextsResponseSchema = z.object({
  marqueeTexts: z.array(z.string()),
  updatedAt: z.string().trim().min(1),
});

export const publicSiteSettingsSchema = z.object({
  codTokenPercentage: z.string().trim().min(1),
  codChargeType: z.string().trim().min(1),
  codChargeValue: z.string().trim().min(1),
  codMinimumAmount: z.string().trim().min(1),
  bacsDiscountPercentage: z.string().trim().min(1),
  whatsappEnabled: z.boolean(),
  smsEnabled: z.boolean(),
  skuPrefix: z.string().trim().min(1),
  skuSeed: z.number().int().nonnegative(),
  orderSeed: z.number().int().nonnegative(),
  updatedAt: z.string().trim().min(1),
});

export type PolicyPage = z.infer<typeof policyPageSchema>;
export type PolicyPageSlug = z.infer<typeof policyPageSlugSchema>;
export type MarqueeTextsResponse = z.infer<typeof marqueeTextsResponseSchema>;
export type PublicSiteSettings = z.infer<typeof publicSiteSettingsSchema>;
