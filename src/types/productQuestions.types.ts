import { z } from 'zod';

export const productQuestionStatusSchema = z.enum(['pending', 'approved', 'rejected']);

export const productQuestionAnswerSchema = z.object({
  id: z.number().int().positive(),
  content: z.string().trim().min(1),
  status: productQuestionStatusSchema,
  createdAt: z.string().trim().min(1),
});

export const productQuestionPublicAskerSchema = z.object({
  firstName: z.string().trim().min(1).nullable(),
  lastInitial: z.string().trim().min(1).nullable(),
});

export const productQuestionProductSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().trim().min(1),
  slug: z.string().trim().min(1),
});

export const publicProductQuestionSchema = z.object({
  id: z.number().int().positive(),
  productId: z.number().int().positive(),
  content: z.string().trim().min(1),
  createdAt: z.string().trim().min(1),
  asker: productQuestionPublicAskerSchema,
  answer: productQuestionAnswerSchema.nullable(),
});

export const myProductQuestionSchema = z.object({
  id: z.number().int().positive(),
  productId: z.number().int().positive(),
  content: z.string().trim().min(1),
  status: productQuestionStatusSchema,
  createdAt: z.string().trim().min(1),
  product: productQuestionProductSchema.nullable(),
  answer: productQuestionAnswerSchema.nullable(),
});

export const productQuestionListResponseSchema = z.object({
  results: z.array(publicProductQuestionSchema),
  totalResults: z.number().int().nonnegative(),
  page: z.number().int().positive(),
  limit: z.number().int().positive(),
});

export const myProductQuestionListResponseSchema = z.object({
  results: z.array(myProductQuestionSchema),
  totalResults: z.number().int().nonnegative(),
  page: z.number().int().positive(),
  limit: z.number().int().positive(),
});

export const createProductQuestionPayloadSchema = z.object({
  content: z.string().trim().min(1).max(2000),
});

export const createProductQuestionResponseSchema = z.object({
  id: z.number().int().positive(),
  productId: z.number().int().positive(),
  content: z.string().trim().min(1),
  status: productQuestionStatusSchema,
  createdAt: z.string().trim().min(1),
});

export interface ProductQuestionsQuery {
  page?: number;
  limit?: number;
}

export interface GetProductQuestionsRequest extends ProductQuestionsQuery {
  productIdOrSlug: string;
}

export interface CreateProductQuestionPayload {
  productIdOrSlug: string;
  content: string;
}

export type ProductQuestionStatus = z.infer<typeof productQuestionStatusSchema>;
export type ProductQuestionAnswer = z.infer<typeof productQuestionAnswerSchema>;
export type ProductQuestionPublicAsker = z.infer<typeof productQuestionPublicAskerSchema>;
export type ProductQuestionProduct = z.infer<typeof productQuestionProductSchema>;
export type PublicProductQuestion = z.infer<typeof publicProductQuestionSchema>;
export type MyProductQuestion = z.infer<typeof myProductQuestionSchema>;
export type ProductQuestionListResponse = z.infer<typeof productQuestionListResponseSchema>;
export type MyProductQuestionListResponse = z.infer<typeof myProductQuestionListResponseSchema>;
export type CreateProductQuestionResponse = z.infer<typeof createProductQuestionResponseSchema>;
