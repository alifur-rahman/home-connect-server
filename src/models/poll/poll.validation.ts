

import { z } from "zod";


const pollTypeEnum = z.enum([
  "maintenance_priority",
  "amenity_selection",
  "community_decision",
  "vendor_selection",
  "budget_allocation",
  "custom",
]);


const pollStatusEnum = z.enum(["draft", "active", "closed", "archived"]);


const allowedVotersEnum = z.enum([
  "all_tenants",
  "property_tenants",
  "landlords_only",
  "admin_only",
  "custom",
]);


const pollOptionSchema = z.object({
  text: z
    .string()
    .min(1, "Option text must be at least 1 character")
    .max(500, "Option text cannot exceed 500 characters"),
  description: z
    .string()
    .max(1000, "Option description cannot exceed 1000 characters")
    .optional(),
  imageUrl: z.string().url("Invalid image URL").optional().or(z.literal("")),
});


export const createPollSchema = z.object({
  body: z
    .object({
      title: z
        .string()
        .min(10, "Title must be at least 10 characters")
        .max(200, "Title cannot exceed 200 characters"),
      description: z
        .string()
        .max(2000, "Description cannot exceed 2000 characters")
        .optional(),
      pollType: pollTypeEnum,
      options: z
        .array(pollOptionSchema)
        .min(2, "Poll must have at least 2 options")
        .max(10, "Poll cannot have more than 10 options"),
      propertyId: z.string().optional(),
      allowedVoters: allowedVotersEnum,
      customVoterIds: z.array(z.string()).optional(),
      maxVotesPerUser: z.number().int().min(1).max(10).optional().default(1),
      allowMultipleSelections: z.boolean().optional().default(false),
      startDate: z.string().datetime().optional(),
      endDate: z.string().datetime().optional(),
      isAnonymous: z.boolean().optional().default(false),
      showResultsBeforeClose: z.boolean().optional().default(false),
    })
    .refine(
      (data) => {
        if (data.allowedVoters === "custom") {
          return (
            data.customVoterIds && data.customVoterIds.length > 0
          );
        }
        return true;
      },
      {
        message: "customVoterIds is required when allowedVoters is 'custom'",
      }
    )
    .refine(
      (data) => {
        if (data.endDate && data.startDate) {
          return new Date(data.endDate) > new Date(data.startDate);
        }
        return true;
      },
      {
        message: "End date must be after start date",
      }
    )
    .refine(
      (data) => {
        if (data.endDate) {
          return new Date(data.endDate) > new Date();
        }
        return true;
      },
      {
        message: "End date must be in the future",
      }
    )
    .refine(
      (data) => {
        if (!data.allowMultipleSelections && data.maxVotesPerUser !== 1) {
          return false;
        }
        return true;
      },
      {
        message:
          "maxVotesPerUser must be 1 when allowMultipleSelections is false",
      }
    ),
});


export const updatePollSchema = z.object({
  body: z
    .object({
      title: z
        .string()
        .min(10, "Title must be at least 10 characters")
        .max(200, "Title cannot exceed 200 characters")
        .optional(),
      description: z
        .string()
        .max(2000, "Description cannot exceed 2000 characters")
        .optional(),
      status: pollStatusEnum.optional(),
      endDate: z.string().datetime().optional(),
      showResultsBeforeClose: z.boolean().optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: "At least one field must be provided for update",
    }),
});


export const voteSchema = z.object({
  body: z.object({
    optionId: z.string().min(1, "Option ID is required"),
  }),
});

export type CreatePollInput = z.infer<typeof createPollSchema>;
export type UpdatePollInput = z.infer<typeof updatePollSchema>;
export type VoteInput = z.infer<typeof voteSchema>;

