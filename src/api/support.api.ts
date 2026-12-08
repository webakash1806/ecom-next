import { buildQueryParams } from '@/helpers/api.helpers';
import type {
  CreateGuestSupportTicketPayload,
  CreateSupportTicketPayload,
  GetMySupportTicketsQuery,
} from '@/types/support.types';
import {
  createGuestSupportTicketPayloadSchema,
  createSupportTicketPayloadSchema,
  supportTicketDetailSchema,
  supportTicketListResponseSchema,
} from '@/types/support.types';

import type { BaseQueryConfig } from './base.query';

const SUPPORT_BASE_PATH = '/support';
const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;

export const buildCreateSupportTicketRequest = (
  payload: CreateSupportTicketPayload
): BaseQueryConfig => {
  return {
    url: SUPPORT_BASE_PATH,
    method: 'POST',
    data: createSupportTicketPayloadSchema.parse(payload),
    schema: supportTicketDetailSchema,
    responseLabel: 'create support ticket response',
  };
};

export const buildCreateGuestSupportTicketRequest = (
  payload: CreateGuestSupportTicketPayload
): BaseQueryConfig => {
  return {
    url: `${SUPPORT_BASE_PATH}/guest`,
    method: 'POST',
    data: createGuestSupportTicketPayloadSchema.parse(payload),
    schema: supportTicketDetailSchema,
    responseLabel: 'create guest support ticket response',
  };
};

export const buildGetMySupportTicketsRequest = (
  query: GetMySupportTicketsQuery = {}
): BaseQueryConfig => {
  const { page = DEFAULT_PAGE, limit = DEFAULT_LIMIT } = query;

  return {
    url: SUPPORT_BASE_PATH,
    method: 'GET',
    params: buildQueryParams({ page, limit }),
    schema: supportTicketListResponseSchema,
    responseLabel: 'my support tickets response',
  };
};

export const buildGetMySupportTicketByIdRequest = (ticketId: number): BaseQueryConfig => {
  return {
    url: `${SUPPORT_BASE_PATH}/${ticketId}`,
    method: 'GET',
    schema: supportTicketDetailSchema,
    responseLabel: 'my support ticket detail response',
  };
};
