import { buildQueryParams } from '@/helpers/api.helpers';
import { readVisitSource } from '@/lib/visit-source';
import type {
  CreateOrderActionRequestPayload,
  GetMyActionRequestsQuery,
  GetMyOrdersQuery,
  PlaceOrderPayload,
} from '@/types/order.types';
import {
  createOrderActionRequestPayloadSchema,
  myActionRequestsResponseSchema,
  myOrdersResponseSchema,
  orderActionRequestSchema,
  orderDetailSchema,
  placeOrderPayloadSchema,
} from '@/types/order.types';
import { publicTrackingSchema, shipmentTrackingSchema } from '@/types/shipment.types';

import type { BaseQueryConfig } from './base.query';

const ORDER_BASE_PATH = '/orders';

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;

export const buildPlaceOrderRequest = (payload: PlaceOrderPayload): BaseQueryConfig => {
  return {
    url: ORDER_BASE_PATH,
    method: 'POST',
    data: { ...placeOrderPayloadSchema.parse(payload), source: readVisitSource() },
    schema: orderDetailSchema,
    responseLabel: 'place order response',
  };
};

export const buildGetMyOrdersRequest = (query: GetMyOrdersQuery = {}): BaseQueryConfig => {
  const { page = DEFAULT_PAGE, limit = DEFAULT_LIMIT, status } = query;

  return {
    url: ORDER_BASE_PATH,
    method: 'GET',
    params: buildQueryParams({
      page,
      limit,
      ...(status ? { status } : {}),
    }),
    schema: myOrdersResponseSchema,
    responseLabel: 'my orders response',
  };
};

export const buildGetMyOrderByIdRequest = (orderId: number): BaseQueryConfig => {
  return {
    url: `${ORDER_BASE_PATH}/${orderId}`,
    method: 'GET',
    schema: orderDetailSchema,
    responseLabel: 'my order detail response',
  };
};

export const buildGetMyOrderTrackingRequest = (orderId: number): BaseQueryConfig => {
  return {
    url: `${ORDER_BASE_PATH}/${orderId}/tracking`,
    method: 'GET',
    schema: shipmentTrackingSchema,
    responseLabel: 'my order tracking response',
  };
};

export const buildGetPublicTrackingRequest = (orderNumber: string): BaseQueryConfig => {
  return {
    url: `${ORDER_BASE_PATH}/track/${encodeURIComponent(orderNumber)}`,
    method: 'GET',
    schema: publicTrackingSchema,
    responseLabel: 'public order tracking response',
  };
};

export const buildCancelMyOrderRequest = (orderId: number): BaseQueryConfig => {
  return {
    url: `${ORDER_BASE_PATH}/${orderId}/cancel`,
    method: 'PATCH',
    schema: orderActionRequestSchema,
    responseLabel: 'cancel my order response',
  };
};

export const buildGetMyActionRequestsRequest = (
  query: GetMyActionRequestsQuery = {}
): BaseQueryConfig => {
  const { page = DEFAULT_PAGE, limit = DEFAULT_LIMIT, status, orderId } = query;

  return {
    url: `${ORDER_BASE_PATH}/my-action-requests`,
    method: 'GET',
    params: buildQueryParams({
      page,
      limit,
      ...(status ? { status } : {}),
      ...(orderId ? { orderId } : {}),
    }),
    schema: myActionRequestsResponseSchema,
    responseLabel: 'my action requests response',
  };
};

export const buildCreateOrderActionRequestRequest = (
  orderId: number,
  payload: CreateOrderActionRequestPayload
): BaseQueryConfig => {
  return {
    url: `${ORDER_BASE_PATH}/${orderId}/action-request`,
    method: 'POST',
    data: createOrderActionRequestPayloadSchema.parse(payload),
    schema: orderActionRequestSchema,
    responseLabel: 'create order action request response',
  };
};

/**
 * Order slip download. Returns the same invoice HTML the admin panel downloads, rendered
 * server-side, so the customer's copy and the admin's copy are the same document.
 */
export const buildDownloadMyOrderInvoiceRequest = (orderId: number): BaseQueryConfig => ({
  url: `${ORDER_BASE_PATH}/${orderId}/download-invoice`,
  method: 'GET',
  responseType: 'blob',
  responseLabel: 'order slip download',
});
