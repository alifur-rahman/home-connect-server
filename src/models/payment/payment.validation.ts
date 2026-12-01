

import { z } from "zod";


export const paymentTypeEnum = z.enum([
  "rent",
  "security_deposit",
  "booking",
  "maintenance",
]);


export const paymentStatusEnum = z.enum([
  "pending",
  "processing",
  "paid",
  "failed",
  "refunded",
  "cancelled",
]);


export const paymentMethodEnum = z.enum([
  "card",
  "bank_transfer",
  "cash",
  "other",
]);


export const createRentPaymentSchema = z.object({
  bookingId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid booking ID format"),
  amount: z
    .number()
    .positive("Amount must be positive")
    .max(1000000, "Amount seems too high"),
  rentMonth: z.string().transform((val) => new Date(val)),
  method: paymentMethodEnum.optional().default("card"),
  notes: z.string().max(500, "Notes cannot exceed 500 characters").optional(),
});


export const createPaymentIntentSchema = z.object({
  paymentId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid payment ID format"),
  returnUrl: z.string().url("Invalid return URL"),
});


export const paymentHistoryQuerySchema = z.object({
  type: paymentTypeEnum.optional(),
  status: paymentStatusEnum.optional(),
  startDate: z
    .string()
    .optional()
    .transform((val) => (val ? new Date(val) : undefined)),
  endDate: z
    .string()
    .optional()
    .transform((val) => (val ? new Date(val) : undefined)),
  page: z
    .string()
    .optional()
    .transform((val) => parseInt(val || "1", 10)),
  limit: z
    .string()
    .optional()
    .transform((val) => Math.min(parseInt(val || "10", 10), 50)),
});


export const upcomingPaymentsQuerySchema = z.object({
  days: z
    .string()
    .optional()
    .transform((val) => Math.min(parseInt(val || "30", 10), 90)),
});


export const paymentIdParamSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid payment ID format"),
});


export const cancelPaymentSchema = z.object({
  reason: z.string().max(500, "Reason cannot exceed 500 characters").optional(),
});


export type CreateRentPaymentInput = z.infer<typeof createRentPaymentSchema>;
export type CreatePaymentIntentInput = z.infer<
  typeof createPaymentIntentSchema
>;
export type PaymentHistoryQueryInput = z.infer<
  typeof paymentHistoryQuerySchema
>;
export type UpcomingPaymentsQueryInput = z.infer<
  typeof upcomingPaymentsQuerySchema
>;
