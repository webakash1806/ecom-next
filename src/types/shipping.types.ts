import { z } from 'zod';

export const calculateShippingPayloadSchema = z.object({
  state: z.string().trim().max(100).optional(),
  country: z.string().trim().min(1).max(10),
  selectedCartItemIds: z.array(z.number().int().positive()).min(1).optional(),
});

export const shippingRateOptionSchema = z.object({
  optionId: z.number().int().positive(),
  title: z.string().trim().min(1),
  price: z.string().trim().min(1),
  tax: z.string().trim().optional(),
  priceWithTax: z.string().trim().optional(),
  description: z.string().nullable(),
});

export const calculateShippingAvailableSchema = z.object({
  available: z.literal(true),
  zoneId: z.number().int().positive(),
  zoneName: z.string().trim().min(1),
  options: z.array(shippingRateOptionSchema),
  freeShippingThreshold: z.number().optional(),
  cartSummary: z
    .object({
      totalWeightGrams: z.number(),
      orderSubtotal: z.string(),
      itemCount: z.number(),
    })
    .optional(),
});

export const calculateShippingUnavailableSchema = z.object({
  available: z.literal(false),
  message: z.string().trim().min(1),
});

export const calculateShippingResponseSchema = z.discriminatedUnion('available', [
  calculateShippingAvailableSchema,
  calculateShippingUnavailableSchema,
]);

export type CalculateShippingPayload = z.infer<typeof calculateShippingPayloadSchema>;
export type CalculateShippingResponse = z.infer<typeof calculateShippingResponseSchema>;
export type ShippingRateOption = z.infer<typeof shippingRateOptionSchema>;
