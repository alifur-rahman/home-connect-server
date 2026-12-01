

import { z } from "zod";


export const verificationStatusEnum = z.enum([
  "pending",
  "under_review",
  "approved",
  "rejected",
]);


export const verifyPropertySchema = z.object({
  body: z.object({
    verificationStatus: verificationStatusEnum,
    verificationNotes: z
      .string()
      .max(1000, "Verification notes cannot exceed 1000 characters")
      .optional(),
  }),
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid property ID format"),
  }),
});


export const uploadDocumentSchema = z.object({
  body: z.object({
    url: z.string().url("Invalid document URL"),
    type: z.enum(["ownership", "identity", "utility_bill", "other"]),
  }),
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid property ID format"),
  }),
});


export const getPendingPropertiesSchema = z.object({
  query: z.object({
    page: z
      .string()
      .optional()
      .transform((val) => parseInt(val || "1", 10)),
    limit: z
      .string()
      .optional()
      .transform((val) => parseInt(val || "10", 10)),
    status: verificationStatusEnum.optional(),
  }),
});


export const propertyIdParamSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid property ID format"),
  }),
});




export const userRoleEnum = z.enum(["tenant", "landlord", "admin", "support"]);


export const userStatusEnum = z.enum(["active", "blocked", "all"]);


export const getUsersSchema = z.object({
  query: z.object({
    page: z
      .string()
      .optional()
      .transform((val) => parseInt(val || "1", 10)),
    limit: z
      .string()
      .optional()
      .transform((val) => Math.min(parseInt(val || "20", 10), 100)), 
    search: z.string().optional(), 
    role: userRoleEnum.optional(), 
    status: userStatusEnum.optional().default("all"), 
    sortBy: z
      .enum(["createdAt", "name", "email", "lastLogin"])
      .optional()
      .default("createdAt"),
    sortOrder: z.enum(["asc", "desc"]).optional().default("desc"),
  }),
});


export const userIdParamSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid user ID format"),
  }),
});


export const updateUserStatusSchema = z.object({
  body: z.object({
    isActive: z.boolean({
      message: "isActive must be a boolean",
    }),
    reason: z
      .string()
      .max(500, "Reason cannot exceed 500 characters")
      .optional(), 
  }),
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid user ID format"),
  }),
});


export const deleteUserSchema = z.object({
  body: z.object({
    reason: z
      .string()
      .max(500, "Reason cannot exceed 500 characters")
      .optional(), 
  }),
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid user ID format"),
  }),
});


export const createStaffAccountSchema = z.object({
  body: z.object({
    name: z
      .string()
      .min(2, "Name must be at least 2 characters")
      .max(100, "Name must be less than 100 characters"),
    email: z.string().email("Invalid email address"),
    password: z
      .string()
      .min(6, "Password must be at least 6 characters")
      .max(100, "Password must be less than 100 characters"),
    role: z.enum(["admin", "support"]).default("support"),
    phone: z
      .string()
      .regex(/^\+?[\d\s\-()]+$/, "Invalid phone number format")
      .optional(),
  }),
});


export type VerifyPropertyInput = z.infer<typeof verifyPropertySchema>;
export type UploadDocumentInput = z.infer<typeof uploadDocumentSchema>;
export type GetPendingPropertiesInput = z.infer<
  typeof getPendingPropertiesSchema
>;
export type GetUsersInput = z.infer<typeof getUsersSchema>;
export type UserIdParamInput = z.infer<typeof userIdParamSchema>;
export type UpdateUserStatusInput = z.infer<typeof updateUserStatusSchema>;
export type DeleteUserInput = z.infer<typeof deleteUserSchema>;
export type CreateStaffAccountInput = z.infer<typeof createStaffAccountSchema>;
