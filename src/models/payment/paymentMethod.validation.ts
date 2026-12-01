

import { z } from "zod";


export const PaymentMethodTypeSchema = z.enum([
  "card",
  "mobile_banking",
  "bank_transfer",
  "digital_wallet",
  "other",
]);


export const CreatePaymentMethodSchema = z.object({
  body: z.object({
    name: z
      .string()
      .min(2, "Name must be at least 2 characters")
      .max(100, "Name cannot exceed 100 characters")
      .trim(),
    type: PaymentMethodTypeSchema,
    configurationDetails: z.record(z.any()).optional(),
    isLive: z.boolean().default(false).optional(),
    displayOrder: z.number().int().min(0).optional(),
    icon: z
      .string()
      .url("Icon must be a valid URL")
      .or(z.string().startsWith("/"))
      .optional(),
    description: z
      .string()
      .max(500, "Description cannot exceed 500 characters")
      .trim()
      .optional(),
  }),
});


export const UpdatePaymentMethodSchema = z.object({
  body: z
    .object({
      name: z
        .string()
        .min(2, "Name must be at least 2 characters")
        .max(100, "Name cannot exceed 100 characters")
        .trim()
        .optional(),
      type: PaymentMethodTypeSchema.optional(),
      configurationDetails: z.record(z.any()).optional(),
      isLive: z.boolean().optional(),
      displayOrder: z.number().int().min(0).optional(),
      icon: z
        .string()
        .url("Icon must be a valid URL")
        .or(z.string().startsWith("/"))
        .optional(),
      description: z
        .string()
        .max(500, "Description cannot exceed 500 characters")
        .trim()
        .optional(),
    })
    .refine(
      (data) => {
        
        return Object.keys(data).length > 0;
      },
      {
        message: "At least one field must be provided for update",
      }
    ),
});


export const PaymentMethodIdSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid ID format"),
  }),
});


export type CreatePaymentMethodInput = z.infer<typeof CreatePaymentMethodSchema>;
export type UpdatePaymentMethodInput = z.infer<typeof UpdatePaymentMethodSchema>;
export type PaymentMethodIdParams = z.infer<typeof PaymentMethodIdSchema>;

