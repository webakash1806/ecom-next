import type { ZodType } from 'zod';

import { ApiError, logError } from '@/helpers/error.helpers';

export const parseApiResponse = <T>(
  schema: ZodType<T>,
  data: unknown,
  responseLabel: string
): T => {
  const parsed = schema.safeParse(data);

  if (parsed.success) {
    return parsed.data;
  }

  logError(parsed.error, responseLabel);
  throw new ApiError(
    `Unexpected response received from ${responseLabel}.`,
    undefined,
    parsed.error.flatten()
  );
};
