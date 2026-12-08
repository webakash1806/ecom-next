import {
  buildCancelMyOrderRequest,
  buildCreateOrderActionRequestRequest,
  buildDownloadMyOrderInvoiceRequest,
  buildGetMyActionRequestsRequest,
  buildGetMyOrderByIdRequest,
  buildGetMyOrderTrackingRequest,
  buildGetMyOrdersRequest,
  buildGetPublicTrackingRequest,
  buildPlaceOrderRequest,
} from '@/api/order.api';
import type {
  CreateOrderActionRequestRequestArg,
  GetMyActionRequestsQuery,
  GetMyOrdersQuery,
  MyActionRequestsResponse,
  MyOrdersResponse,
  OrderActionRequest,
  OrderDetail,
  PlaceOrderPayload,
} from '@/types/order.types';
import type { PublicTracking, ShipmentTracking } from '@/types/shipment.types';

import { appApi } from './appApi';

export const orderApi = appApi.injectEndpoints({
  endpoints: (builder) => ({
    getMyOrders: builder.query<MyOrdersResponse, GetMyOrdersQuery | void>({
      query: (params) => buildGetMyOrdersRequest(params ?? {}),
      providesTags: ['Orders'],
    }),
    getMyActionRequests: builder.query<MyActionRequestsResponse, GetMyActionRequestsQuery | void>({
      query: (params) => buildGetMyActionRequestsRequest(params ?? {}),
      providesTags: ['Orders'],
    }),
    // Blob, not JSON: the server returns a ready-made HTML document.
    downloadMyOrderInvoice: builder.mutation<Blob, number>({
      query: (orderId) => buildDownloadMyOrderInvoiceRequest(orderId),
    }),
    getMyOrderById: builder.query<OrderDetail, number>({
      query: (orderId) => buildGetMyOrderByIdRequest(orderId),
      providesTags: (_result, _error, orderId) => [{ type: 'Orders', id: `order-${orderId}` }],
    }),
    getMyOrderTracking: builder.query<ShipmentTracking, number>({
      query: (orderId) => buildGetMyOrderTrackingRequest(orderId),
      providesTags: (_result, _error, orderId) => [
        { type: 'Orders', id: `order-tracking-${orderId}` },
      ],
    }),
    getPublicTracking: builder.query<PublicTracking, string>({
      query: (orderNumber) => buildGetPublicTrackingRequest(orderNumber),
      providesTags: (_result, _error, orderNumber) => [
        { type: 'Orders', id: `public-tracking-${orderNumber}` },
      ],
    }),
    placeOrder: builder.mutation<OrderDetail, PlaceOrderPayload>({
      query: buildPlaceOrderRequest,
      invalidatesTags: ['Cart', 'Orders'],
    }),
    cancelMyOrder: builder.mutation<OrderActionRequest, number>({
      query: (orderId) => buildCancelMyOrderRequest(orderId),
      invalidatesTags: (_result, _error, orderId) => [
        'Orders',
        { type: 'Orders', id: `order-${orderId}` },
      ],
    }),
    createOrderActionRequest: builder.mutation<
      OrderActionRequest,
      CreateOrderActionRequestRequestArg
    >({
      query: ({ orderId, payload }) => buildCreateOrderActionRequestRequest(orderId, payload),
      invalidatesTags: (_result, _error, { orderId }) => [
        'Orders',
        { type: 'Orders', id: `order-${orderId}` },
      ],
    }),
  }),
});

export const {
  useCancelMyOrderMutation,
  useCreateOrderActionRequestMutation,
  useGetMyActionRequestsQuery,
  useDownloadMyOrderInvoiceMutation,
  useGetMyOrderByIdQuery,
  useLazyGetMyOrderByIdQuery,
  useGetMyOrderTrackingQuery,
  useGetMyOrdersQuery,
  useGetPublicTrackingQuery,
  usePlaceOrderMutation,
} = orderApi;
