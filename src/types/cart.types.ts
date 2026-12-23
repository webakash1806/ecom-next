import { z } from 'zod';

const cartCouponSchema = z.object({
  code: z.string().trim().min(1),
  discountType: z.enum(['percentage', 'fixed_amount']),
  discountAmount: z.string().trim().min(1),
});

const cartProductRefSchema = z.object({
  id: z.number().int().positive(),
  feedId: z.string().optional(),
  name: z.string().trim().min(1),
  slug: z.string().trim().min(1),
  price: z.string().nullable().optional().default(null),
  regularPrice: z.string().nullable().optional().default(null),
  salePrice: z.string().nullable().optional().default(null),
  onSale: z.boolean().optional().default(false),
  manageStock: z.boolean(),
  stockQuantity: z.number().int().nullable(),
  stockStatus: z.enum(['instock', 'outofstock', 'onbackorder']),
  primaryImage: z
    .object({
      url: z.string().trim().min(1),
      altText: z.string().nullable(),
    })
    .nullable(),
});

const cartVariationRefSchema = z
  .object({
    id: z.number().int().positive(),
    feedId: z.string().optional(),
    sku: z.string().nullable(),
    price: z.string().nullable().optional().default(null),
    regularPrice: z.string().nullable().optional().default(null),
    salePrice: z.string().nullable().optional().default(null),
    onSale: z.boolean().optional().default(false),
    manageStock: z.boolean(),
    stockQuantity: z.number().int().nullable(),
    stockStatus: z.enum(['instock', 'outofstock', 'onbackorder']),
    imageUrl: z.string().nullable(),
    attributes: z.array(
      z.object({
        attributeName: z.string().trim().min(1),
        value: z.string().trim().min(1),
      })
    ),
  })
  .nullable();

const cartCodChargeSchema = z.object({
  type: z.string().trim().min(1),
  value: z.string().trim().min(1),
  amount: z.string().trim().min(1),
});

export const cartItemSchema = z.object({
  id: z.number().int().positive(),
  productId: z.number().int().positive(),
  variationId: z.number().int().positive().nullable(),
  quantity: z.number().int().positive(),
  price: z.string().trim().min(1),
  gstRate: z.string().trim().min(1),
  product: cartProductRefSchema,
  variation: cartVariationRefSchema,
  createdAt: z.string().trim().min(1),
  updatedAt: z.string().trim().min(1),
});

export const cartSchema = z.object({
  id: z.number().int().positive(),
  userId: z.number().int().positive(),
  currency: z.string().trim().min(1),
  subtotal: z.string().trim().min(1),
  coupon: cartCouponSchema.nullable(),
  discountAmount: z.string().trim().min(1),
  taxTotal: z.string().trim().min(1),
  cgst: z.string().trim().min(1),
  sgst: z.string().trim().min(1),
  codCharge: cartCodChargeSchema.nullable().optional(),
  codTokenAmount: z.string().nullable().optional(),
  total: z.string().trim().min(1),
  itemCount: z.number().int().nonnegative(),
  items: z.array(cartItemSchema),
  updatedAt: z.string().trim().min(1),
});

export interface AddCartItemPayload {
  productId: number;
  quantity?: number;
  variationId?: number;
}

export interface UpdateCartItemPayload {
  itemId: number;
  quantity: number;
}

export interface RemoveCartItemPayload {
  itemId: number;
}

export interface ApplyCartCouponPayload {
  code: string;
}

export type Cart = z.infer<typeof cartSchema>;
export type CartCoupon = z.infer<typeof cartCouponSchema>;
export type CartItem = z.infer<typeof cartItemSchema>;
