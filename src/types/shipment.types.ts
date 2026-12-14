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

export const shipmentTrackingSchema = z.object({
  parcelFiles: z.array(parcelFileSchema).optional().default([]),
  carrier: z.string().trim().min(1),
  courierName: z.string().nullable().optional(),
  awb: z.string().trim().min(1),
  trackingUrl: z.string().nullable(),
  status: z.string().trim().min(1),
  estimatedDelivery: z.string().nullable(),
  checkpoints: z.array(shipmentCheckpointSchema),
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
});

export type PublicTracking = z.infer<typeof publicTrackingSchema>;

export type ShipmentCheckpoint = z.infer<typeof shipmentCheckpointSchema>;
export type ShipmentTracking = z.infer<typeof shipmentTrackingSchema>;
