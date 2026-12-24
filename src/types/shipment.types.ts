import { z } from 'zod';

export const shipmentCheckpointSchema = z.object({
  description: z.string().trim().min(1),
  location: z.string().nullable(),
  timestamp: z.string().trim().min(1),
});

export const parcelFileSchema = z.object({
  url: z.string().trim().min(1),
  name: z.string(),
  mimeType: z.string(),
});
export type ParcelFile = z.infer<typeof parcelFileSchema>;

const parcelSchema = z.object({
  /** What is in this parcel; empty when it holds the whole order. */
  items: z
    .array(z.object({ name: z.string(), quantity: z.number() }))
    .optional()
    .default([]),
  parcelFiles: z.array(parcelFileSchema).optional().default([]),
  carrier: z.string().trim().min(1),
  courierName: z.string().nullable().optional(),
  awb: z.string().trim().min(1),
  trackingUrl: z.string().nullable(),
  status: z.string().trim().min(1),
  estimatedDelivery: z.string().nullable(),
  checkpoints: z.array(shipmentCheckpointSchema),
});

/** The newest parcel, and every parcel of the order (newest first; missing from an older server). */
export const shipmentTrackingSchema = parcelSchema.extend({
  parcels: z.array(parcelSchema).optional(),
});

/**
 * Public tracking payload. Served without auth, so it carries only where the
 * parcel is - never the buyer's name, address, contact details or order value.
 */
export const publicTrackingSchema = z.object({
  orderNumber: z.string().trim().min(1),
  orderStatus: z.string().trim().min(1),
  placedAt: z.string().trim().min(1),
  carrier: z.string().nullable(),
  courierName: z.string().nullable(),
  awb: z.string().nullable(),
  status: z.string().nullable(),
  estimatedDelivery: z.string().nullable(),
  trackingUrl: z.string().nullable(),
  checkpoints: z.array(shipmentCheckpointSchema),
  /** Every parcel, newest first; missing from an older server. */
  parcels: z.array(parcelSchema.omit({ items: true, parcelFiles: true })).optional(),
});

export type PublicTracking = z.infer<typeof publicTrackingSchema>;

export type ShipmentCheckpoint = z.infer<typeof shipmentCheckpointSchema>;
export type ShipmentParcel = z.infer<typeof parcelSchema>;
export type ShipmentTracking = z.infer<typeof shipmentTrackingSchema>;
