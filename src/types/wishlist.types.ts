import { z } from 'zod';

import { productPrimaryImageSchema } from './catalog.types';

export const wishlistProductSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().trim().min(1),
  slug: z.string().trim().min(1),
  price: z.string().nullable(),
  primaryImage: productPrimaryImageSchema.nullable(),
});

export const wishlistItemSchema = z.object({
  id: z.number().int().positive(),
  productId: z.number().int().positive(),
  product: wishlistProductSchema,
  createdAt: z.string().trim().min(1),
});

export const wishlistResponseSchema = z.object({
  results: z.array(wishlistItemSchema),
  page: z.number().int().positive(),
  limit: z.number().int().positive(),
  totalPages: z.number().int().nonnegative(),
  totalResults: z.number().int().nonnegative(),
  currency: z.string().trim().min(1),
});

export const wishlistToggleResultSchema = z.object({
  wishlisted: z.boolean(),
});

export interface WishlistQueryParams {
  page?: number;
  limit?: number;
}

export interface ToggleWishlistPayload {
  productId: number;
}

export type WishlistItem = z.infer<typeof wishlistItemSchema>;
export type WishlistResponse = z.infer<typeof wishlistResponseSchema>;
export type WishlistToggleResult = z.infer<typeof wishlistToggleResultSchema>;
