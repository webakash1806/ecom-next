import { z } from 'zod';

export const paymentGatewaySchema = z.enum([
  'cod',
  'bacs',
  'razorpay',
  'paytm',
  'payuindia',
  'phonepe',
  'cashfree',
]);
export const paymentTransactionTypeSchema = z.enum(['full_payment', 'cod_token']);
export const paymentGatewayConfigSchema = z.object({
  gateway: z.string().trim().min(1),
  isEnabled: z.boolean(),
  sortOrder: z.number().int().nonnegative(),
});
export const paymentGatewayConfigsResponseSchema = z.array(paymentGatewayConfigSchema);
export const paymentBankDetailTypeSchema = z.enum(['domestic', 'international']);

export const domesticPaymentBankDetailsSchema = z.object({
  beneficiaryName: z.string().trim().min(1),
  accountNumber: z.string().trim().min(1),
  ifscCode: z.string().trim().min(1),
  accountType: z.string().trim().min(1),
  bankName: z.string().trim().min(1),
  branch: z.string().trim().min(1),
  upiId: z.string().trim().min(1).nullable().optional(),
  qrCode: z.string().trim().min(1).nullable().optional(),
  updatedAt: z.string().trim().min(1),
});
export const internationalPaymentBankDetailsSchema = z.object({
  beneficiaryName: z.string().trim().min(1),
  accountNumber: z.string().trim().min(1),
  ifscCode: z.string().trim().min(1),
  swiftCode: z.string().trim().min(1),
  accountType: z.string().trim().min(1),
  bankName: z.string().trim().min(1),
  branch: z.string().trim().min(1),
  updatedAt: z.string().trim().min(1),
});
export const paymentBankDetailsSchema = z.union([
  internationalPaymentBankDetailsSchema,
  domesticPaymentBankDetailsSchema,
]);
export const paymentBankDetailsResponseSchema = paymentBankDetailsSchema.nullable();

export const initiatePaymentPayloadSchema = z.object({
  orderId: z.number().int().positive(),
  gateway: paymentGatewaySchema,
  type: paymentTransactionTypeSchema.optional(),
});

export const verifyPaymentPayloadSchema = z.object({
  gateway: paymentGatewaySchema,
  payload: z.record(z.string(), z.unknown()),
});

export const initiatePaymentResponseSchema = z.object({
  transactionId: z.number().int().positive(),
  gateway: paymentGatewaySchema,
  gatewayOrderId: z.string().nullable(),
  checkoutData: z.record(z.string(), z.unknown()),
});

export const verifyPaymentResponseSchema = z.object({
  success: z.boolean(),
  orderId: z.number().int().positive(),
  transactionId: z.number().int().positive(),
});

export const paymentTransactionSchema = z.object({
  // 0 when the payment is only marked on the order itself.
  id: z.number().int().nonnegative(),
  // Also `manual_upi`, `manual_bacs`...: money our team received outside the website.
  gateway: z.string().trim().min(1),
  type: z.string().optional(),
  gatewayOrderId: z.string().nullable(),
  gatewayPaymentId: z.string().nullable(),
  status: z.string().trim().min(1),
  amount: z.string().trim().min(1),
  currency: z.string().trim().min(1),
  createdAt: z.string().trim().min(1),
  updatedAt: z.string().trim().min(1),
});

export const orderTransactionsResponseSchema = z.array(paymentTransactionSchema);

export const SUPPORTED_PAYMENT_GATEWAYS = paymentGatewaySchema.options;
export const isSupportedPaymentGateway = (value: string): value is PaymentGateway => {
  return SUPPORTED_PAYMENT_GATEWAYS.includes(value as PaymentGateway);
};

export type PaymentGateway = z.infer<typeof paymentGatewaySchema>;
export type PaymentTransactionType = z.infer<typeof paymentTransactionTypeSchema>;
export type PaymentGatewayConfig = z.infer<typeof paymentGatewayConfigSchema>;
export type PaymentBankDetailType = z.infer<typeof paymentBankDetailTypeSchema>;
export type PaymentBankDetails = z.infer<typeof paymentBankDetailsSchema>;
export type InitiatePaymentPayload = z.infer<typeof initiatePaymentPayloadSchema>;
export type VerifyPaymentPayload = z.infer<typeof verifyPaymentPayloadSchema>;
export type InitiatePaymentResponse = z.infer<typeof initiatePaymentResponseSchema>;
export type VerifyPaymentResponse = z.infer<typeof verifyPaymentResponseSchema>;
export type PaymentTransaction = z.infer<typeof paymentTransactionSchema>;
