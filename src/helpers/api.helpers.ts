import type { PaginationParams } from '@/types/api.types';

export const extractData = <T>(response: { data: T } | T): T => {
  if (typeof response === 'object' && response !== null && 'data' in response) {
    return (response as { data: T }).data;
  }
  return response as T;
};

export const buildQueryParams = (params: Record<string, unknown>): Record<string, string> => {
  return Object.entries(params).reduce(
    (acc, [key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        acc[key] = String(value);
      }
      return acc;
    },
    {} as Record<string, string>,
  );
};

export const buildPaginationParams = (params: PaginationParams): Record<string, string> => {
  const { page = 1, limit = 10, sortBy, projectBy, ...rest } = params;

  return buildQueryParams({
    page,
    limit,
    ...(sortBy && { sortBy }),
    ...(projectBy && { projectBy }),
    ...rest,
  });
};

export const createFormData = (data: Record<string, unknown>): FormData => {
  const formData = new FormData();

  Object.entries(data).forEach(([key, value]) => {
    if (value instanceof File) {
      formData.append(key, value);
      return;
    }

    if (Array.isArray(value)) {
      value.forEach((item) => formData.append(key, String(item)));
      return;
    }

    if (value !== undefined && value !== null) {
      formData.append(key, String(value));
    }
  });

  return formData;
};
