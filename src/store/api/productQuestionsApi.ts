import {
  buildCreateProductQuestionRequest,
  buildGetMyProductQuestionsRequest,
  buildGetProductQuestionsRequest,
} from '@/api/productQuestions.api';
import type {
  CreateProductQuestionPayload,
  CreateProductQuestionResponse,
  GetProductQuestionsRequest,
  MyProductQuestionListResponse,
} from '@/types/productQuestions.types';
import type { ProductQuestionListResponse } from '@/types/productQuestions.types';

import { appApi } from './appApi';

export const productQuestionsApi = appApi.injectEndpoints({
  endpoints: (builder) => ({
    getProductQuestions: builder.query<ProductQuestionListResponse, GetProductQuestionsRequest>({
      query: buildGetProductQuestionsRequest,
      providesTags: (_result, _error, arg) => [
        { type: 'ProductQuestions', id: `product-${arg.productIdOrSlug}` },
      ],
    }),
    createProductQuestion: builder.mutation<
      CreateProductQuestionResponse,
      CreateProductQuestionPayload
    >({
      query: buildCreateProductQuestionRequest,
      invalidatesTags: (_result, _error, arg) => [
        'ProductQuestions',
        { type: 'ProductQuestions', id: `product-${arg.productIdOrSlug}` },
      ],
    }),
    getMyProductQuestions: builder.query<
      MyProductQuestionListResponse,
      void | { page?: number; limit?: number }
    >({
      query: (query) => buildGetMyProductQuestionsRequest(query ?? {}),
      providesTags: ['ProductQuestions'],
    }),
  }),
});

export const {
  useCreateProductQuestionMutation,
  useGetMyProductQuestionsQuery,
  useGetProductQuestionsQuery,
} = productQuestionsApi;
