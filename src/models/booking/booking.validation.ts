
import { z } from "zod";


export const createBookingSchema = z.object({
  propertyId: z.string().min(1, "Property ID is required"),
  checkIn: z.string().transform((val) => new Date(val)),
  checkOut: z.string().transform((val) => new Date(val)),
  specialRequests: z.string().optional(),
  leaseDurationInMonths: z
    .number()
    .int("Lease duration must be a whole number")
    .min(1, "Lease duration must be at least 1 month")
    .max(120, "Lease duration cannot exceed 120 months (10 years)")
    .optional()
    .refine(
      (val) => {
        return val === undefined || (val >= 1 && val <= 120);
      },
      {
        message: "Lease duration must be between 1 and 120 months",
      },
    ),
  leaseDocumentURL: z
    .string()
    .url("Lease document URL must be a valid URL")
    .optional()
    .or(z.literal("")),
  setupRecurringPayment: z.boolean().optional(),
  documents: z.array(z.object({
    name: z.string(),
    type: z.string(),
    url: z.string().url()
  })).optional(),
  tourId: z.string().optional(),
}).refine(
  (data) => {
    const checkIn = new Date(data.checkIn);
    const checkOut = new Date(data.checkOut);
    return checkOut > checkIn;
  },
  {
    message: "Check-out date must be after check-in date",
  },
);

export const bookingPaymentSchema = z.object({
  bookingId: z.string().min(1, "Booking ID is required"),
  returnUrl: z.string().url("Valid return URL is required"),
});

export const cancelBookingSchema = z.object({
  reason: z.string().min(1, "Cancellation reason is required"),
});

export const bookingIdSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid booking ID format"),
});
