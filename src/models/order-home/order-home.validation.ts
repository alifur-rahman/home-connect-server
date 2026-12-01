
import { z } from "zod";

export const createOrderHomeSchema = z.object({
  body: z.object({
    listingType: z.enum(["rent", "sale", "both"], {
      required_error: "Listing type is required",
    }),
    preferences: z.object({
      preferredLocations: z.array(z.string()).optional(),
      city: z.string().optional(),
      neighborhood: z.string().optional(),
      propertyType: z
        .enum([
          "apartment",
          "house",
          "condo",
          "villa",
          "townhouse",
          "studio",
          "land",
          "commercial",
        ])
        .optional(),
      bedrooms: z.number().int().positive().optional(),
      bathrooms: z.number().int().positive().optional(),
      minArea: z.number().positive().optional(),
      maxArea: z.number().positive().optional(),
      areaUnit: z.enum(["sqft", "sqm", "acres", "hectares"]).optional(),
      minBudget: z.number().positive().optional(),
      maxBudget: z.number().positive().optional(),
      currency: z.string().optional(),
      furnished: z.boolean().optional(),
      petFriendly: z.boolean().optional(),
      parking: z.boolean().optional(),
      amenities: z.array(z.string()).optional(),
      moveInDate: z.string().datetime().optional(),
      specialRequirements: z.string().max(2000).optional(),
    }),
    packageId: z.enum(["basic", "premium", "elite"], {
      required_error: "Package ID is required",
    }),
    paymentMethod: z.string().optional(),
    notes: z.string().max(2000).optional(),
  }),
});

export const orderIdSchema = z.object({
  params: z.object({
    id: z.string().min(1, "Order ID is required"),
  }),
});

export const acceptOrderSchema = z.object({
  params: z.object({
    id: z.string().min(1, "Order ID is required"),
  }),
  body: z.object({
    assignedTo: z.string().min(1, "Assigned user ID is required"),
  }),
});

export const respondToOrderSchema = z.object({
  params: z.object({
    id: z.string().min(1, "Order ID is required"),
  }),
  body: z.object({
    response: z.string().min(1, "Response is required").max(5000),
    suggestions: z.array(z.string()).optional(),
  }),
});

export const completeOrderSchema = z.object({
  params: z.object({
    id: z.string().min(1, "Order ID is required"),
  }),
});

export const requestRefundSchema = z.object({
  params: z.object({
    id: z.string().min(1, "Order ID is required"),
  }),
  body: z.object({
    reason: z.string().max(500).optional(),
  }),
});

export const processRefundSchema = z.object({
  params: z.object({
    id: z.string().min(1, "Order ID is required"),
  }),
});

export const updatePaymentStatusSchema = z.object({
  params: z.object({
    id: z.string().min(1, "Order ID is required"),
  }),
  body: z.object({
    paymentStatus: z.enum(["paid", "failed"]),
    paymentIntentId: z.string().optional(),
    transactionId: z.string().optional(),
  }),
});

