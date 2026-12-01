

import { z } from "zod";


const MongoIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid ID format");


export const ExpenseCategorySchema = z.enum([
  "tax",
  "utility",
  "maintenance",
  "renovation",
  "marketing",
  "insurance",
  "legal",
  "management",
  "other",
]);


export const CurrencySchema = z.enum(["BDT", "USD", "EUR", "GBP"]);


export const CreateExpenseSchema = z.object({
  propertyId: MongoIdSchema,
  title: z
    .string()
    .min(3, "Title must be at least 3 characters")
    .max(200, "Title cannot exceed 200 characters")
    .trim(),
  description: z
    .string()
    .max(1000, "Description cannot exceed 1000 characters")
    .trim()
    .optional(),
  amount: z
    .number({ message: "Amount must be a number" })
    .positive("Amount must be a positive number greater than zero")
    .min(0.01, "Amount must be at least 0.01"),
  currency: CurrencySchema.default("BDT"),
  category: ExpenseCategorySchema,
  dateIncurred: z
    .string()
    .datetime()
    .or(z.date())
    .transform((val) => (typeof val === "string" ? new Date(val) : val)),
  attachmentURL: z
    .string()
    .url("Attachment URL must be a valid URL")
    .optional()
    .or(z.literal("")),
  isRecurring: z.boolean().default(false).optional(),
});


export const UpdateExpenseSchema = z
  .object({
    title: z
      .string()
      .min(3, "Title must be at least 3 characters")
      .max(200, "Title cannot exceed 200 characters")
      .trim()
      .optional(),
    description: z
      .string()
      .max(1000, "Description cannot exceed 1000 characters")
      .trim()
      .optional(),
    amount: z
      .number({ message: "Amount must be a number" })
      .positive("Amount must be a positive number greater than zero")
      .min(0.01, "Amount must be at least 0.01")
      .optional(),
    currency: CurrencySchema.optional(),
    category: ExpenseCategorySchema.optional(),
    dateIncurred: z
      .string()
      .datetime()
      .or(z.date())
      .transform((val) => (typeof val === "string" ? new Date(val) : val))
      .optional(),
    attachmentURL: z
      .string()
      .url("Attachment URL must be a valid URL")
      .optional()
      .or(z.literal("")),
    isRecurring: z.boolean().optional(),
  })
  .refine(
    (data) => {
      
      return Object.keys(data).length > 0;
    },
    {
      message: "At least one field must be provided for update",
    }
  );


export const ExpenseIdSchema = z.object({
  id: MongoIdSchema,
});


const stringToInt = z
  .string()
  .transform((val) => parseInt(val, 10))
  .optional();

const stringToDate = z
  .string()
  .datetime()
  .or(z.date())
  .transform((val) => (typeof val === "string" ? new Date(val) : val))
  .optional();

export const ExpenseFiltersSchema = z.object({
  propertyId: MongoIdSchema.optional(),
  landlordId: MongoIdSchema.optional(),
  category: ExpenseCategorySchema.optional(),
  startDate: stringToDate,
  endDate: stringToDate,
  isRecurring: z
    .string()
    .transform((val) => val === "true")
    .optional(),
  sortBy: z
    .enum(["dateIncurred", "amount", "createdAt", "category"])
    .default("dateIncurred"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
  page: stringToInt.default(1),
  limit: stringToInt.default(10),
});


export const ExpenseSummarySchema = z.object({
  propertyId: MongoIdSchema.optional(),
  landlordId: MongoIdSchema.optional(),
  startDate: stringToDate,
  endDate: stringToDate,
});


export type CreateExpenseInput = z.infer<typeof CreateExpenseSchema>;
export type UpdateExpenseInput = z.infer<typeof UpdateExpenseSchema>;
export type ExpenseIdParams = z.infer<typeof ExpenseIdSchema>;
export type ExpenseFiltersInput = z.infer<typeof ExpenseFiltersSchema>;
export type ExpenseSummaryInput = z.infer<typeof ExpenseSummarySchema>;

