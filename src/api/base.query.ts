import type { BaseQueryFn } from '@reduxjs/toolkit/query';

import type { AxiosError, AxiosRequestConfig, Method } from 'axios';
import type { ZodType } from 'zod';

import axiosInstance from '@/config/axios.config';
import { parseApiResponse } from '@/helpers/api-response.helpers';
import { ApiError } from '@/helpers/error.helpers';
import { serverErrorMessage } from '@/lib/connection';
import type { ApiErrorResponse } from '@/types/api.types';

export type BaseQueryErrorStatus = number | 'FETCH_ERROR' | 'PARSING_ERROR' | 'CUSTOM_ERROR';

export interface BaseQueryError {
  status: BaseQueryErrorStatus;
  data?:
    | ApiErrorResponse
    | string
    | { message?: string; errors?: Record<string, string[]>; details?: unknown };
  message: string;
}

export interface BaseQueryConfig extends Omit<AxiosRequestConfig, 'baseURL' | 'url' | 'method'> {
  url: string;
  method?: Method;
  schema?: ZodType<unknown>;
  responseLabel?: string;
}

const isAxiosError = (error: unknown): error is AxiosError<ApiErrorResponse | string> => {
  return error !== null && typeof error === 'object' && 'isAxiosError' in error;
};

const normalizeBaseQueryError = (error: unknown): BaseQueryError => {
  if (error instanceof ApiError) {
    return {
      status: error.statusCode ?? 'PARSING_ERROR',
      data:
        typeof error.details === 'string'
          ? error.details
          : {
              message: error.message,
              details: error.details,
            },
      message: error.message,
    };
  }

  if (isAxiosError(error)) {
    const status = error.response?.status;
    const body = error.response?.data;
    // A proxy in front of the server answers with a web page, not with a message.
    const payload = typeof body === 'string' && body.trim().startsWith('<') ? undefined : body;

    if (!status) {
      return {
        status: 'FETCH_ERROR',
        data: payload,
        message: error.message || 'Network request failed',
      };
    }

    const payloadMessage = typeof payload === 'string' ? payload : payload?.message;

    return {
      status,
      data: payload,
      message:
        payloadMessage ||
        (status >= 500
          ? serverErrorMessage(status, error.config?.method)
          : error.message || 'Request failed'),
    };
  }

  if (error instanceof Error) {
    return {
      status: 'CUSTOM_ERROR',
      data: { message: error.message },
      message: error.message,
    };
  }

  return {
    status: 'CUSTOM_ERROR',
    data: { message: 'Unexpected error' },
    message: 'Unexpected error',
  };
};

export const baseQuery: BaseQueryFn<
  BaseQueryConfig | Promise<BaseQueryConfig>,
  unknown,
  BaseQueryError
> = async (request) => {
  try {
    const { url, method = 'GET', schema, responseLabel, ...config } = await request;
    const response = await axiosInstance.request({
      url,
      method,
      ...config,
    });

    const data = schema
      ? parseApiResponse(schema, response.data, responseLabel ?? `${method} ${url}`)
      : response.data;

    return { data };
  } catch (error) {
    return { error: normalizeBaseQueryError(error) };
  }
};
