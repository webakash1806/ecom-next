import { z } from 'zod';

import type { AttributePageType } from '@/helpers/catalog.helpers';

export const catalogSortByValues = [
  'price:asc',
  'price:desc',
  'name:asc',
  'name:desc',
  'createdAt:asc',
  'createdAt:desc',
] as const;

export const categoryRefSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().trim().min(1),
  slug: z.string().trim().min(1),
});

/** Every copy with its width, up to full size, so the browser picks one for the screen. */
export const imageSrcSetSchema = z.string().nullable().optional();

export const categoryFlatSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().trim().min(1),
  slug: z.string().trim().min(1),
  description: z.string().nullable(),
  parentId: z.number().int().positive().nullable(),
  imageUrl: z.string().nullable(),
  imageSrcSet: imageSrcSetSchema,
  productCount: z.number().int().nonnegative(),
});

export const categoryChildSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().trim().min(1),
  slug: z.string().trim().min(1),
  imageUrl: z.string().nullable(),
  imageSrcSet: imageSrcSetSchema,
  productCount: z.number().int().nonnegative(),
});

export const categoryDetailSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().trim().min(1),
  slug: z.string().trim().min(1),
  description: z.string().nullable(),
  imageUrl: z.string().nullable(),
  imageSrcSet: imageSrcSetSchema,
  parentId: z.number().int().positive().nullable(),
  productCount: z.number().int().nonnegative(),
  children: z.array(categoryChildSchema),
});

export interface CatalogCategoryNode {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  imageSrcSet?: string | null;
  productCount: number;
  children: CatalogCategoryNode[];
}

export const categoryNodeSchema: z.ZodType<CatalogCategoryNode> = z.lazy(() =>
  z.object({
    id: z.number().int().positive(),
    name: z.string().trim().min(1),
    slug: z.string().trim().min(1),
    description: z.string().nullable(),
    imageUrl: z.string().nullable(),
    imageSrcSet: imageSrcSetSchema,
    productCount: z.number().int().nonnegative(),
    children: z.array(categoryNodeSchema),
  })
);

export const productPrimaryImageSchema = z.object({
  url: z.string().trim().min(1),
  srcSet: imageSrcSetSchema,
  altText: z.string().nullable(),
});

export const productImageSchema = z.object({
  id: z.number().int().positive(),
  url: z.string().trim().min(1),
  srcSet: imageSrcSetSchema,
  altText: z.string().nullable(),
  isPrimary: z.boolean(),
  sortOrder: z.number().int(),
});

export const productAttributeSchema = z.object({
  name: z.string().trim().min(1),
  value: z.string().nullable(),
  isVisible: z.boolean(),
  /** The list of every product with this value: /compatible-model/x/, /product-code/x/, ... */
  listPage: z
    .object({
      type: z.enum(['compatible-model', 'product-code', 'compatible-brand']),
      slug: z.string().min(1),
    })
    .nullish(),
});

export const productVariationAttributeSchema = z.object({
  attributeName: z.string().trim().min(1),
  value: z.string().trim().min(1),
});

export const productVariationSchema = z.object({
  id: z.number().int().positive(),
  feedId: z.string().optional(),
  sku: z.string().nullable(),
  price: z.string().nullable(),
  regularPrice: z.string().nullable(),
  salePrice: z.string().nullable(),
  onSale: z.boolean(),
  warranty: z.string().nullable().optional().default(null),
  stockStatus: z.string().trim().min(1),
  stockQuantity: z.number().int().nullable(),
  imageUrl: z.string().nullable().optional().default(null),
  images: productImageSchema.array().optional().default([]),
  attributes: productVariationAttributeSchema.array(),
  linkQuery: z.string().optional().default(''),
});

export const productReviewSchema = z.object({
  id: z.number().int().positive(),
  reviewerName: z.string().trim().min(1),
  rating: z.number(),
  review: z.string().nullable(),
  isVerified: z.boolean(),
  createdAt: z.string().nullable(),
});

export const catalogProductDetailSchema = z.object({
  id: z.number().int().positive(),
  orderCount: z.number().int().nonnegative().optional().default(0),
  /** This product's ID in the Google feed; the ad tags must send the same one. */
  feedId: z.string().optional(),
  name: z.string().trim().min(1),
  slug: z.string().trim().min(1),
  sku: z.string().nullable(),
  type: z.string().trim().min(1),
  status: z.string().trim().min(1),
  brandId: z.number().int().positive().nullable(),
  brand: z.object({ name: z.string(), slug: z.string().optional() }).nullable().optional(),
  shortDescription: z.string().nullable(),
  description: z.string().nullable(),
  price: z.string().nullable(),
  regularPrice: z.string().nullable(),
  salePrice: z.string().nullable(),
  onSale: z.boolean(),
  gstRate: z.string().trim().min(1),
  stockStatus: z.string().trim().min(1),
  stockQuantity: z.number().int().nullable(),
  isFeatured: z.boolean(),
  averageRating: z.string().trim().min(1),
  ratingCount: z.number().int().nonnegative(),
  reviewsAllowed: z.boolean(),
  warranty: z.string().nullable().optional().default(null),
  weight: z.string().nullable(),
  weightUnit: z.string().trim().min(1).optional().default('g'),
  dimensionUnit: z.string().trim().min(1).optional().default('cm'),
  dimensions: z.object({
    length: z.string().nullable(),
    width: z.string().nullable(),
    height: z.string().nullable(),
  }),
  images: productImageSchema.array(),
  categories: categoryRefSchema.array(),
  attributes: productAttributeSchema.array(),
  variations: productVariationSchema.array(),
  reviews: productReviewSchema.array(),
  currency: z.string().trim().min(1).default('INR'),
});

export const catalogProductSchema = z.object({
  id: z.number().int().positive(),
  feedId: z.string().optional(),
  name: z.string().trim().min(1),
  slug: z.string().trim().min(1),
  type: z.string().trim().min(1).optional().default('simple'),
  price: z.string().nullable(),
  regularPrice: z.string().nullable(),
  salePrice: z.string().nullable(),
  priceRange: z
    .object({
      min: z.string().nullable(),
      max: z.string().nullable(),
    })
    .nullable()
    .optional()
    .default(null),
  onSale: z.boolean(),
  stockStatus: z.string().trim().min(1),
  isFeatured: z.boolean(),
  averageRating: z.string().trim().min(1),
  ratingCount: z.number().int().nonnegative(),
  primaryImage: productPrimaryImageSchema.nullable(),
  categories: categoryRefSchema.array(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

export const catalogProductsResponseSchema = z.object({
  results: catalogProductSchema.array(),
  page: z.number().int().positive(),
  limit: z.number().int().positive(),
  totalPages: z.number().int().nonnegative(),
  totalResults: z.number().int().nonnegative(),
  currency: z.string().trim().min(1).default('INR'),
});

export const catalogBrandSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().trim().min(1),
  slug: z.string().trim().min(1),
  description: z.string().nullable(),
  imageUrl: z.string().nullable(),
  imageSrcSet: imageSrcSetSchema,
  isActive: z.boolean(),
  productCount: z.number().int().nonnegative(),
});

export const catalogBrandsResponseSchema = z.object({
  results: catalogBrandSchema.array(),
  totalResults: z.number().int().nonnegative(),
});

export const bannerRedirectTypeSchema = z.enum(['brand', 'category', 'product', 'policy', 'page']);

export const categoryPageBannerSchema = z.object({
  id: z.number().int().positive(),
  imageUrl: z.string().trim().min(1),
  imageSrcSet: imageSrcSetSchema,
  redirectType: bannerRedirectTypeSchema,
  redirectSlug: z.string().trim().min(1),
  sortOrder: z.number().int().nonnegative(),
});

export const categoryPageSchema = z.object({
  category: categoryFlatSchema,
  // Sorted here, for the server and the browser alike, so the row doesn't change order on arrival.
  subcategories: categoryChildSchema
    .array()
    .transform((items) =>
      items.sort((left, right) =>
        left.name.localeCompare(right.name, 'en', { sensitivity: 'base' })
      )
    ),
  banners: categoryPageBannerSchema.array(),
  products: catalogProductsResponseSchema,
});

export const catalogCategoriesResponseSchema = z.object({
  results: categoryFlatSchema.array(),
});

export const catalogCategoriesTreeResponseSchema = z.object({
  results: z.array(categoryNodeSchema),
});

export type CatalogSortBy = (typeof catalogSortByValues)[number];
export type CategoryLink = z.infer<typeof categoryRefSchema>;
export type CatalogBrand = z.infer<typeof catalogBrandSchema>;
export type CatalogBrandList = z.infer<typeof catalogBrandsResponseSchema>;
export type CatalogCategoryChild = z.infer<typeof categoryChildSchema>;
export type CatalogCategoryDetail = z.infer<typeof categoryDetailSchema>;
export type CatalogCategory = z.infer<typeof categoryFlatSchema>;
export type CatalogCategoryList = z.infer<typeof catalogCategoriesResponseSchema>;
export type CatalogCategoryPage = z.infer<typeof categoryPageSchema>;
export type CatalogCategoryTreeList = z.infer<typeof catalogCategoriesTreeResponseSchema>;
export type CatalogProduct = z.infer<typeof catalogProductSchema>;
export type CatalogProductAttribute = z.infer<typeof productAttributeSchema>;
export type CatalogProductDetail = z.infer<typeof catalogProductDetailSchema>;
export type CatalogProductImage = z.infer<typeof productImageSchema>;
export type CatalogProductList = z.infer<typeof catalogProductsResponseSchema>;
export type CatalogProductReview = z.infer<typeof productReviewSchema>;
export type CatalogProductVariation = z.infer<typeof productVariationSchema>;
export type CatalogCategoryPageBanner = z.infer<typeof categoryPageBannerSchema>;

export interface CatalogProductsParams {
  page?: number;
  limit?: number;
  sortBy?: CatalogSortBy;
  categoryId?: number;
  brand?: string;
  brandId?: number;
  search?: string;
  condition?: string;
  attribute?: AttributePageType;
  term?: string;
  inStock?: boolean;
  onSale?: boolean;
  minPrice?: number;
  maxPrice?: number;
}

export interface CatalogBrandProductsParams {
  page?: number;
  limit?: number;
  sortBy?: CatalogSortBy;
  inStock?: boolean;
}
