import { z } from 'zod';

export const newsletterSubscribePayloadSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(255),
});

export const newsletterSubscriberSchema = z.object({
  id: z.number().int().positive(),
  email: z.string().trim().toLowerCase().email(),
  status: z.enum(['ACTIVE', 'UNSUBSCRIBED']),
  createdAt: z.string().trim().min(1),
  updatedAt: z.string().trim().min(1),
});

export type NewsletterSubscribePayload = z.infer<typeof newsletterSubscribePayloadSchema>;
export type NewsletterSubscriber = z.infer<typeof newsletterSubscriberSchema>;
