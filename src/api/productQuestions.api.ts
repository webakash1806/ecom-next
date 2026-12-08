import { buildQueryParams } from '@/helpers/api.helpers';
import type {
  CreateProductQuestionPayload,
  GetProductQuestionsRequest,
  ProductQuestionsQuery,
} from '@/types/productQuestions.types';
import {
  createProductQuestionPayloadSchema,
  createProductQuestionResponseSchema,
  myProductQuestionListResponseSchema,
  productQuestionListResponseSchema,
} from '@/types/productQuestions.types';

import type { BaseQueryConfig } from './base.query';

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;

export const buildGetProductQuestionsRequest = ({
  productIdOrSlug,
  page = DEFAULT_PAGE,
  limit = DEFAULT_LIMIT,
}: GetProductQuestionsRequest): BaseQueryConfig => ({
  url: `/products/${productIdOrSlug}/questions`,
  method: 'GET',
  params: buildQueryParams({ page, limit }),
  schema: productQuestionListResponseSchema,
  responseLabel: 'product questions response',
});

export const buildCreateProductQuestionRequest = ({
  productIdOrSlug,
  content,
}: CreateProductQuestionPayload): BaseQueryConfig => ({
  url: `/products/${productIdOrSlug}/questions`,
  method: 'POST',
  data: createProductQuestionPayloadSchema.parse({ content }),
  schema: createProductQuestionResponseSchema,
  responseLabel: 'create product question response',
});

export const buildGetMyProductQuestionsRequest = (
  query: ProductQuestionsQuery = {}
): BaseQueryConfig => ({
  url: '/product-questions/mine',
  method: 'GET',
  params: buildQueryParams({
    page: query.page ?? DEFAULT_PAGE,
    limit: query.limit ?? DEFAULT_LIMIT,
  }),
  schema: myProductQuestionListResponseSchema,
  responseLabel: 'my product questions response',
});
