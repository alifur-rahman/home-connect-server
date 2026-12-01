

import { z } from "zod";


const objectIdPattern = /^[0-9a-fA-F]{24}$/;


const notificationTypes = [
  "message",
  "booking",
  "payment",
  "property",
  "maintenance",
  "system",
] as const;


export const notificationIdParamSchema = z.object({
  notificationId: z
    .string()
    .regex(objectIdPattern, "Invalid notification ID format"),
});


export const getNotificationsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20).optional(),
  unreadOnly: z.enum(["true", "false"]).optional(),
  type: z.enum(notificationTypes).optional(),
});


export const createNotificationSchema = z.object({
  userId: z.string().regex(objectIdPattern, "Invalid user ID format"),
  type: z.enum(notificationTypes),
  title: z
    .string()
    .min(1, "Title is required")
    .max(200, "Title cannot exceed 200 characters"),
  message: z
    .string()
    .min(1, "Message is required")
    .max(1000, "Message cannot exceed 1000 characters"),
  data: z.record(z.string(), z.unknown()).optional(),
});


export type NotificationIdParam = z.infer<typeof notificationIdParamSchema>;
export type GetNotificationsQuery = z.infer<typeof getNotificationsQuerySchema>;
export type CreateNotificationInput = z.infer<typeof createNotificationSchema>;
