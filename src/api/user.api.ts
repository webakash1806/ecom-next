import { authUserResponseSchema } from '@/types/auth.types';

import type { BaseQueryConfig } from './base.query';

const USERS_BASE = '/users';

export interface UpdateMyDetailsPayload {
  firstName?: string;
  lastName?: string;
  password?: string;
  preferredCurrency?: string;
}

export const buildUpdateMyDetailsRequest = (data: UpdateMyDetailsPayload): BaseQueryConfig => {
  return {
    url: USERS_BASE,
    method: 'PATCH',
    data,
    schema: authUserResponseSchema,
    responseLabel: 'update my details response',
  };
};

export const buildDeleteMyDetailsRequest = (): BaseQueryConfig => {
  return {
    url: USERS_BASE,
    method: 'DELETE',
  };
};
