import { z } from 'zod';

export const placeOrderAddressSchema = z.object({
  firstName: z.string().max(255).optional(),
  lastName: z.string().max(255).optional(),
  company: z.string().max(500).optional(),
  address1: z.string().max(500),
  address2: z.string().max(500).optional(),
  city: z.string().max(255),
  state: z.string().max(100).optional(),
  postcode: z.string().max(50).optional(),
  country: z.string().max(10).optional(),
  countryCode: z.string().max(10).optional(),
  phone: z.string().max(50).optional(),
  email: z.string().trim().toLowerCase().email().optional(),
});

export const placeOrderPayloadSchema = z
  .object({
    paymentMethod: z.string().trim().min(1).max(50),
    customerNote: z.string().max(1000).optional(),
    addressId: z.number().int().positive().optional(),
    shippingAddress: placeOrderAddressSchema.optional(),
    billingAddress: placeOrderAddressSchema.optional(),
    /** The buyer's own GST number. Separate, as billingAddress is left out when same as shipping. */
    billingGstin: z.string().max(15).optional(),
    shippingOptionId: z.number().int().positive().optional(),
    couponCode: z.string().trim().min(1).max(100).optional(),
    codTokenPayment: z.enum(['online', 'offline']).optional(),
    /**
     * The INR total from POST /cart/quote that the buyer actually saw. The server
     * recomputes the order and rejects it if the two differ, so a price that moves
     * between quoting and submitting surfaces as an error instead of a surprise charge.
     */
    expectedTotal: z.number().min(0).optional(),
    selectedCartItemIds: z.array(z.number().int().positive()).min(1),
  })
  .refine((value) => Boolean(value.addressId || value.shippingAddress), {
    message: 'Either addressId or shippingAddress is required.',
  });

const orderDetailItemSchema = z.object({
  id: z.number().int().positive(),
  productId: z.number().int().positive().nullable(),
  variationId: z.number().int().positive().nullable(),
  name: z.string().trim().min(1),
  sku: z.string().nullable(),
  quantity: z.number().int().positive(),
  unitPrice: z.string().trim().min(1),
  gstRate: z.string().trim().min(1),
  subtotal: z.string().trim().min(1),
  taxableSubtotal: z.string().trim().min(1).optional(),
  taxableDiscountTotal: z.string().trim().min(1).optional(),
  total: z.string().trim().min(1),
  variation: z
    .object({
      id: z.number().int().positive(),
      sku: z.string().nullable(),
      attributes: z.array(
        z.object({
          attributeName: z.string().trim().min(1),
          value: z.string().trim().min(1),
        })
      ),
    })
    .nullable()
    .optional(),
  product: z
    .object({
      primaryImage: z
        .object({
          url: z.string().trim().min(1),
        })
        .nullable()
        .optional(),
    })
    .nullable()
    .optional(),
});

const billingAddressSnapshotSchema = z.object({
  firstName: z.string().nullable(),
  lastName: z.string().nullable(),
  company: z.string().nullable(),
  address1: z.string().nullable(),
  address2: z.string().nullable(),
  city: z.string().nullable(),
  state: z.string().nullable(),
  postcode: z.string().nullable(),
  country: z.string().trim().min(1),
  phone: z.string().nullable(),
  email: z.string().trim().toLowerCase().nullable(),
});

const shippingAddressSnapshotSchema = z.object({
  firstName: z.string().nullable(),
  lastName: z.string().nullable(),
  company: z.string().nullable(),
  address1: z.string().nullable(),
  address2: z.string().nullable(),
  city: z.string().nullable(),
  state: z.string().nullable(),
  postcode: z.string().nullable(),
  country: z.string().trim().min(1),
});

const orderCouponSchema = z.object({
  code: z.string().trim().min(1),
  discountAmount: z.string().trim().min(1),
});

const actionRequestItemSchema = z.object({
  id: z.number().int().positive(),
  productId: z.number().int().positive().nullable(),
  variationId: z.number().int().positive().nullable(),
  name: z.string().trim().min(1),
  oldQuantity: z.number().int().nonnegative(),
  newQuantity: z.number().int().nonnegative(),
  newProductId: z.number().int().positive().nullable(),
  newVariationId: z.number().int().positive().nullable(),
  newProductName: z.string().nullable().optional(),
  newProductPrice: z.string().nullable().optional(),
  note: z.string().nullable(),
  imageUrl: z.string().nullable().optional(),
  newImageUrl: z.string().nullable().optional(),
});

export const orderActionRequestSchema = z.object({
  id: z.number().int().positive(),
  orderId: z.number().int().positive(),
  orderNumber: z.string().trim().min(1),
  actionType: z.string().trim().min(1),
  status: z.string().trim().min(1),
  reason: z.string().nullable(),
  adminNote: z.string().nullable(),
  items: z.array(actionRequestItemSchema),
  reviewedAt: z.string().trim().min(1).nullable(),
  createdAt: z.string().trim().min(1),
  updatedAt: z.string().trim().min(1),
});

export const orderDetailSchema = z.object({
  id: z.number().int().positive(),
  orderNumber: z.string().trim().min(1),
  status: z.string().trim().min(1),
  currency: z.string().trim().min(1),
  exchangeRateUsed: z.string().nullable(),
  subtotal: z.string().trim().min(1),
  taxableSubtotal: z.string().trim().min(1).optional(),
  taxableDiscountTotal: z.string().trim().min(1).optional(),
  discountTotal: z.string().trim().min(1),
  shippingTotal: z.string().trim().min(1),
  taxTotal: z.string().trim().min(1),
  cgst: z.string().trim().min(1),
  sgst: z.string().trim().min(1),
  igst: z.string().trim().min(1),
  total: z.string().trim().min(1),
  codChargeAmount: z.string().nullable().optional(),
  codTokenAmount: z.string().nullable(),
  codTokenStatus: z.string().trim().min(1),
  // Left to pay after an approved change made a paid order dearer.
  remainingAmount: z.string().optional(),
  paymentMethod: z.string().nullable(),
  paymentMethodTitle: z.string().nullable(),
  customerNote: z.string().nullable(),
  coupon: orderCouponSchema.nullable(),
  billingAddress: billingAddressSnapshotSchema,
  billingGstin: z.string().nullable().optional(),
  shippingAddress: shippingAddressSnapshotSchema,
  items: z.array(orderDetailItemSchema),
  itemCount: z.number().int().nonnegative(),
  createdAt: z.string().trim().min(1),
  updatedAt: z.string().trim().min(1),
});

export const orderStatusSchema = z.enum([
  'pending',
  'processing',
  'on_hold',
  'ready_to_dispatch',
  'shipped',
  'delivered',
  'cancelled',
  'refunded',
  'failed',
  'returned',
]);

export const orderActionTypeSchema = z.enum(['cancel', 'modify', 'replace']);

export const orderActionRequestStatusSchema = z.enum(['pending', 'approved', 'rejected']);

export const orderSummarySchema = z.object({
  id: z.number().int().positive(),
  orderNumber: z.string().trim().min(1),
  status: orderStatusSchema,
  currency: z.string().trim().min(1),
  total: z.string().trim().min(1),
  codTokenAmount: z.string().nullable(),
  codTokenStatus: z.string().trim().min(1),
  // Left to pay after an approved change made a paid order dearer.
  remainingAmount: z.string().optional(),
  paymentMethod: z.string().nullable(),
  paymentMethodTitle: z.string().nullable(),
  itemCount: z.number().int().nonnegative(),
  createdAt: z.string().trim().min(1),
});

export const myOrdersResponseSchema = z.object({
  results: z.array(orderSummarySchema),
  page: z.number().int().positive(),
  limit: z.number().int().positive(),
  totalPages: z.number().int().nonnegative(),
  totalResults: z.number().int().nonnegative(),
});

export const createOrderActionRequestItemSchema = z.object({
  productId: z.number().int().positive().optional(),
  variationId: z.number().int().positive().nullable().optional(),
  name: z.string().trim().min(1).max(500),
  oldQuantity: z.number().int().nonnegative(),
  newQuantity: z.number().int().nonnegative(),
  newProductId: z.number().int().positive().optional(),
  newVariationId: z.number().int().positive().nullable().optional(),
  newProductName: z.string().nullable().optional(),
  note: z.string().trim().max(1000).optional(),
});

export const createOrderActionRequestPayloadSchema = z.object({
  actionType: orderActionTypeSchema,
  reason: z.string().trim().max(2000).optional(),
  items: z.array(createOrderActionRequestItemSchema).optional(),
});

export const myActionRequestsResponseSchema = z.object({
  results: z.array(orderActionRequestSchema),
  page: z.number().int().positive(),
  limit: z.number().int().positive(),
  totalPages: z.number().int().nonnegative(),
  totalResults: z.number().int().nonnegative(),
});

export interface GetMyOrdersQuery {
  page?: number;
  limit?: number;
  status?: z.infer<typeof orderStatusSchema>;
}

export interface GetMyActionRequestsQuery {
  page?: number;
  limit?: number;
  status?: z.infer<typeof orderActionRequestStatusSchema>;
  orderId?: number;
}

export interface CreateOrderActionRequestRequestArg {
  orderId: number;
  payload: CreateOrderActionRequestPayload;
}

export type CreateOrderActionRequestItem = z.infer<typeof createOrderActionRequestItemSchema>;
export type CreateOrderActionRequestPayload = z.infer<typeof createOrderActionRequestPayloadSchema>;
export type PlaceOrderPayload = z.infer<typeof placeOrderPayloadSchema>;
export type PlaceOrderAddress = z.infer<typeof placeOrderAddressSchema>;
export type OrderDetailItem = z.infer<typeof orderDetailItemSchema>;
export type OrderActionRequest = z.infer<typeof orderActionRequestSchema>;
export type OrderActionRequestStatus = z.infer<typeof orderActionRequestStatusSchema>;
export type OrderActionType = z.infer<typeof orderActionTypeSchema>;
export type OrderDetail = z.infer<typeof orderDetailSchema>;
export type OrderStatus = z.infer<typeof orderStatusSchema>;
export type OrderSummary = z.infer<typeof orderSummarySchema>;
export type MyActionRequestsResponse = z.infer<typeof myActionRequestsResponseSchema>;
export type MyOrdersResponse = z.infer<typeof myOrdersResponseSchema>;
