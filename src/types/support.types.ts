import { z } from 'zod';

export const supportTicketCategorySchema = z.enum([
  'ORDER_ISSUE',
  'PAYMENT',
  'GENERAL',
  'REQUEST_CANCELLATION',
  'SHIPMENT_LOGISTIC',
  'RETURN_REPLACEMENT',
  'TECHNICAL_INSTALLATION',
]);
export const supportTicketStatusSchema = z.enum(['OPEN', 'IN_PROGRESS', 'RESOLVED']);
export const supportMessageSenderRoleSchema = z.enum(['USER', 'ADMIN']);
export const loggedInSupportTypeSchema = z.enum([
  'REQUEST_CANCELLATION',
  'SHIPMENT_LOGISTIC',
  'RETURN_REPLACEMENT',
  'TECHNICAL_INSTALLATION',
]);
export const guestSupportCategorySchema = z.enum(['ORDER_ISSUE', 'PAYMENT', 'GENERAL']);

export const createSupportTicketPayloadSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(255),
  countryCode: z.string().trim().min(1).max(10),
  phone: z.string().trim().min(1).max(20),
  orderId: z.string().trim().min(1).max(50),
  supportType: loggedInSupportTypeSchema,
  issueType: z.string().trim().min(1).max(255),
  comment: z.string().trim().min(1).max(1000),
  consent: z.literal(true),
});

export const createGuestSupportTicketPayloadSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().toLowerCase().email(),
  phone: z.string().trim().min(1).max(20),
  subject: z.string().trim().min(1).max(255),
  category: guestSupportCategorySchema,
  message: z.string().trim().min(1).max(5000),
});

export const supportMessageSchema = z.object({
  id: z.number().int().positive(),
  senderId: z.number().int().positive().nullable(),
  senderRole: supportMessageSenderRoleSchema,
  message: z.string().trim().min(1),
  createdAt: z.string().trim().min(1),
});

export const supportTicketSummarySchema = z.object({
  id: z.number().int().positive(),
  userId: z.number().int().positive().nullable(),
  subject: z.string().trim().min(1),
  category: supportTicketCategorySchema,
  status: supportTicketStatusSchema,
  guestName: z.string().trim().min(1).nullable().optional(),
  guestEmail: z.string().trim().toLowerCase().email().nullable().optional(),
  guestPhone: z.string().trim().min(1).max(20).nullable().optional(),
  orderId: z.number().int().positive().nullable().optional(),
  issueType: z.string().trim().min(1).nullable().optional(),
  contactEmail: z.string().trim().toLowerCase().email().nullable().optional(),
  contactCountryCode: z.string().trim().min(1).max(10).nullable().optional(),
  contactPhone: z.string().trim().min(1).max(20).nullable().optional(),
  consent: z.boolean().nullable().optional(),
  createdAt: z.string().trim().min(1),
  updatedAt: z.string().trim().min(1),
});

export const supportTicketDetailSchema = supportTicketSummarySchema.extend({
  messages: z.array(supportMessageSchema),
});

export const supportTicketListResponseSchema = z.object({
  results: z.array(supportTicketSummarySchema),
  totalResults: z.number().int().nonnegative(),
  page: z.number().int().positive(),
  limit: z.number().int().positive(),
});

export interface GetMySupportTicketsQuery {
  page?: number;
  limit?: number;
}

export type SupportTicketCategory = z.infer<typeof supportTicketCategorySchema>;
export type SupportTicketStatus = z.infer<typeof supportTicketStatusSchema>;
export type SupportMessageSenderRole = z.infer<typeof supportMessageSenderRoleSchema>;
export type LoggedInSupportType = z.infer<typeof loggedInSupportTypeSchema>;
export type CreateSupportTicketPayload = z.infer<typeof createSupportTicketPayloadSchema>;
export type CreateGuestSupportTicketPayload = z.infer<typeof createGuestSupportTicketPayloadSchema>;
export type SupportMessage = z.infer<typeof supportMessageSchema>;
export type SupportTicketSummary = z.infer<typeof supportTicketSummarySchema>;
export type SupportTicketDetail = z.infer<typeof supportTicketDetailSchema>;
export type SupportTicketListResponse = z.infer<typeof supportTicketListResponseSchema>;
