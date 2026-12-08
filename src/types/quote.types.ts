import { z } from 'zod';

/**
 * The authoritative checkout quote from POST /cart/quote.
 *
 * Every figure the checkout summary shows comes from here. The client must NOT derive
 * totals, taxes, discounts or charges of its own - the server owns that arithmetic, and
 * a second implementation on this side is what previously made the page disagree with
 * the amount actually charged.
 */

const quoteAddressSchema = z.object({
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  company: z.string().optional(),
  address1: z.string(),
  address2: z.string().optional(),
  city: z.string(),
  state: z.string().optional(),
  postcode: z.string().optional(),
  country: z.string(),
  countryCode: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().optional(),
});

export const cartQuotePayloadSchema = z.object({
  selectedCartItemIds: z.array(z.number().int().positive()).min(1).optional(),
  addressId: z.number().int().positive().optional(),
  shippingAddress: quoteAddressSchema.optional(),
  billingAddress: quoteAddressSchema.optional(),
  shippingOptionId: z.number().int().positive().optional(),
  paymentMethod: z.string().optional(),
  couponCode: z.string().optional(),
});

const quoteLineSchema = z.object({
  cartItemId: z.number(),
  quantity: z.number(),
  unitPrice: z.string(),
  gstRate: z.string(),
  gross: z.string(),
  discount: z.string(),
  net: z.string(),
  tax: z.string(),
  taxableValue: z.string(),
});

const quoteCouponSchema = z.object({
  code: z.string(),
  /** false means the coupon did not qualify for this selection - show `reason`. */
  applied: z.boolean(),
  discountAmount: z.string(),
  discountAmountTaxable: z.string().optional(),
  reason: z.string().nullable(),
});

const quoteShippingOptionSchema = z.object({
  optionId: z.number(),
  title: z.string(),
  price: z.string(),
  description: z.string().nullable(),
});

export const cartQuoteSchema = z.object({
  currency: z.string(),
  selectedCartItemIds: z.array(z.number()),
  lines: z.array(quoteLineSchema),
  subtotal: z.string(),
  subtotalTaxable: z.string().optional(),
  taxableValue: z.string(),
  coupon: quoteCouponSchema.nullable(),
  bacsDiscount: z.string(),
  bacsDiscountTaxable: z.string().optional(),
  discountTotal: z.string(),
  discountTotalTaxable: z.string().optional(),
  netItems: z.string(),
  shippingOptions: z.array(quoteShippingOptionSchema),
  selectedShippingOptionId: z.number().nullable(),
  shippingTotal: z.string(),
  shippingTax: z.string(),
  shippingUnavailableReason: z.string().nullable(),
  shippingOptionChangedReason: z.string().nullable(),
  freeShippingThreshold: z.string().nullable(),
  freeShippingRemaining: z.string().nullable(),
  codChargeAmount: z.string().nullable(),
  codChargeTax: z.string(),
  codUnavailableReason: z.string().nullable(),
  itemTax: z.string(),
  taxTotal: z.string(),
  cgst: z.string(),
  sgst: z.string(),
  igst: z.string(),
  taxType: z.string(),
  roundOff: z.string(),
  total: z.string(),
  /** INR and unconverted. Echo back to placeOrder as expectedTotal. */
  expectedTotal: z.string(),
  codTokenAmount: z.string().nullable(),
  codBalanceDue: z.string().nullable(),
});

export type CartQuotePayload = z.infer<typeof cartQuotePayloadSchema>;
export type CartQuote = z.infer<typeof cartQuoteSchema>;
export type CartQuoteLine = z.infer<typeof quoteLineSchema>;
export type CartQuoteShippingOption = z.infer<typeof quoteShippingOptionSchema>;
