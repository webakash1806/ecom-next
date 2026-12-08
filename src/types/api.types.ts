export interface ApiErrorResponse {
  code?: number | string;
  message: string;
  errors?: Record<string, string[]>;
  stack?: string;
}

export interface PaginationParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  projectBy?: string;
  [key: string]: unknown;
}

export interface PaginatedResponse<T> {
  results: T[];
  page: number;
  limit: number;
  totalPages: number;
  totalResults: number;
}
