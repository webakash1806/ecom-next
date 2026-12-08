import {
  buildCreateGuestSupportTicketRequest,
  buildCreateSupportTicketRequest,
  buildGetMySupportTicketByIdRequest,
  buildGetMySupportTicketsRequest,
} from '@/api/support.api';
import type {
  CreateGuestSupportTicketPayload,
  CreateSupportTicketPayload,
  GetMySupportTicketsQuery,
  SupportTicketDetail,
  SupportTicketListResponse,
} from '@/types/support.types';

import { appApi } from './appApi';

export const supportApi = appApi.injectEndpoints({
  endpoints: (builder) => ({
    getMySupportTickets: builder.query<SupportTicketListResponse, GetMySupportTicketsQuery | void>({
      query: (params) => buildGetMySupportTicketsRequest(params ?? {}),
      providesTags: ['Support'],
    }),
    getMySupportTicketById: builder.query<SupportTicketDetail, number>({
      query: (ticketId) => buildGetMySupportTicketByIdRequest(ticketId),
      providesTags: (_result, _error, ticketId) => [{ type: 'Support', id: `ticket-${ticketId}` }],
    }),
    createSupportTicket: builder.mutation<SupportTicketDetail, CreateSupportTicketPayload>({
      query: buildCreateSupportTicketRequest,
      invalidatesTags: ['Support'],
    }),
    createGuestSupportTicket: builder.mutation<
      SupportTicketDetail,
      CreateGuestSupportTicketPayload
    >({
      query: buildCreateGuestSupportTicketRequest,
    }),
  }),
});

export const {
  useCreateGuestSupportTicketMutation,
  useCreateSupportTicketMutation,
  useGetMySupportTicketByIdQuery,
  useGetMySupportTicketsQuery,
} = supportApi;
