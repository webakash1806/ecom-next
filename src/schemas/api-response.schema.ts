import { z } from 'zod';

export const apiMessageResponseSchema = z
  .union([
    z.string(),
    z.undefined(),
    z.object({
      message: z.string(),
      otp: z.union([z.string(), z.number()]).optional(),
    }),
  ])
  .transform((value) => {
    if (typeof value === 'string') {
      return {
        message: value || 'Request completed successfully',
      };
    }

    if (value === undefined) {
      return {
        message: 'Request completed successfully',
      };
    }

    return {
      message: value.message,
      ...(value.otp !== undefined ? { otp: String(value.otp) } : {}),
    };
  });

export type ApiMessageResponse = z.infer<typeof apiMessageResponseSchema>;
