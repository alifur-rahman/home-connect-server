

import { z } from "zod";


const MongoIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid ID format");


export const MaintenanceStatusSchema = z.enum([
  "reported",
  "in_progress",
  "completed",
  "cancelled",
]);


export const MaintenancePrioritySchema = z.enum(["urgent", "medium", "low"]);


export const MaintenanceCategorySchema = z.enum([
  "plumbing",
  "electrical",
  "hvac",
  "appliances",
  "structural",
  "pest_control",
  "cleaning",
  "other",
]);


export const CreateMaintenanceRequestSchema = z.object({
  propertyId: MongoIdSchema,
  title: z
    .string()
    .min(5, "Title must be at least 5 characters")
    .max(200, "Title cannot exceed 200 characters")
    .trim(),
  description: z
    .string()
    .min(20, "Description must be at least 20 characters")
    .max(2000, "Description cannot exceed 2000 characters")
    .trim(),
  category: MaintenanceCategorySchema,
  priority: MaintenancePrioritySchema.default("medium"),
  images: z.array(z.string().url("Invalid image URL")).max(10, "Maximum 10 images allowed").optional(),
});


export const UpdateMaintenanceRequestSchema = z
  .object({
    status: MaintenanceStatusSchema.optional(),
    estimatedCost: z
      .number()
      .min(0, "Estimated cost cannot be negative")
      .optional(),
    completionDate: z
      .string()
      .datetime()
      .or(z.date())
      .transform((val) => (typeof val === "string" ? new Date(val) : val))
      .optional(),
    assignedVendorId: z
      .string()
      .regex(/^[0-9a-fA-F]{24}$/, "Invalid vendor ID format")
      .optional()
      .or(z.literal("")), 
  })
  .refine(
    (data) => {
      
      return Object.keys(data).length > 0;
    },
    {
      message: "At least one field must be provided",
    }
  );


export const MaintenanceRequestIdSchema = z.object({
  id: MongoIdSchema,
});


const stringToInt = z
  .string()
  .transform((val) => parseInt(val, 10))
  .optional();

export const MaintenanceFiltersSchema = z.object({
  status: MaintenanceStatusSchema.optional(),
  priority: MaintenancePrioritySchema.optional(),
  category: MaintenanceCategorySchema.optional(),
  propertyId: MongoIdSchema.optional(),
  tenantId: MongoIdSchema.optional(),
  landlordId: MongoIdSchema.optional(),
  sortBy: z
    .enum(["createdAt", "priority", "status", "completionDate"])
    .default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
  page: stringToInt.default(1),
  limit: stringToInt.default(10),
});


export type CreateMaintenanceRequestInput = z.infer<
  typeof CreateMaintenanceRequestSchema
>;
export type UpdateMaintenanceRequestInput = z.infer<
  typeof UpdateMaintenanceRequestSchema
>;
export type MaintenanceRequestIdParams = z.infer<
  typeof MaintenanceRequestIdSchema
>;
export type MaintenanceFiltersInput = z.infer<
  typeof MaintenanceFiltersSchema
>;

