

import { z } from "zod";


const objectIdPattern = /^[0-9a-fA-F]{24}$/;


export const partnerIdParamSchema = z.object({
  partnerId: z.string().regex(objectIdPattern, "Invalid partner ID format"),
});


export const messageIdParamSchema = z.object({
  messageId: z.string().regex(objectIdPattern, "Invalid message ID format"),
});


export const sendMessageSchema = z.object({
  receiverId: z.string().regex(objectIdPattern, "Invalid receiver ID format"),
  message: z
    .string()
    .min(1, "Message cannot be empty")
    .max(2000, "Message cannot exceed 2000 characters")
    .trim(),
  propertyId: z.string().regex(objectIdPattern, "Invalid property ID format").optional(),
  messageType: z.enum(["text", "image", "system", "offer"]).optional(),
  metadata: z.record(z.string(), z.any()).optional(),
});


export const chatHistoryQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  before: z.coerce.date().optional(),
});


export type PartnerIdParam = z.infer<typeof partnerIdParamSchema>;
export type MessageIdParam = z.infer<typeof messageIdParamSchema>;
export type SendMessageInput = z.infer<typeof sendMessageSchema>;
export type ChatHistoryQuery = z.infer<typeof chatHistoryQuerySchema>;
