
import { Document, Schema, Types, model, models } from "mongoose";
import { IBooking } from "./booking.interface";

export type IBookingDocument = Document<unknown, {}, IBooking> &
  IBooking & {
    _id: Types.ObjectId;
  };

const bookingSchema = new Schema<IBookingDocument>(
  {
    property: {
      type: Schema.Types.ObjectId,
      ref: "Property",
      required: [true, "Property reference is required"],
    },
    tenant: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Tenant reference is required"],
    },
    landlord: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Landlord reference is required"],
    },
    checkIn: {
      type: Date,
      required: [true, "Check-in date is required"],
    },
    checkOut: {
      type: Date,
      required: [true, "Check-out date is required"],
    },
    totalDays: {
      type: Number,
      required: [true, "Total days is required"],
      min: [1, "Total days must be at least 1"],
    },
    totalAmount: {
      type: Number,
      required: [true, "Total amount is required"],
      min: [0, "Total amount cannot be negative"],
    },
    advanceAmount: {
      type: Number,
      required: false,
    },
    securityDeposit: {
      type: Number,
      required: [true, "Security deposit is required"],
      min: [0, "Security deposit cannot be negative"],
    },
    status: {
      type: String,
      enum: ["pending", "approved", "confirmed", "cancelled", "completed"],
      default: "pending",
    },
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded"],
      default: "pending",
    },
    documents: [
      {
        name: { type: String, required: true },
        type: { type: String, required: true },
        url: { type: String, required: true },
      },
    ],
    paymentIntentId: String,
    stripeSessionId: String,
    cancellationReason: String,
    specialRequests: String,
    leaseDurationInMonths: {
      type: Number,
      required: false,
      min: [1, "Lease duration must be at least 1 month"],
      max: [120, "Lease duration cannot exceed 120 months (10 years)"],
    },
    leaseDocumentURL: {
      type: String,
      trim: true,
      validate: {
        validator: function (url: string | undefined) {
          if (!url) return true;
          return /^https?:\/\/.+/.test(url);
        },
        message: "Lease document URL must be a valid HTTP/HTTPS URL",
      },
    },

    isRecurringPayment: {
      type: Boolean,
      default: false,
      index: true,
    },
    stripeSubscriptionId: {
      type: String,
      trim: true,
      sparse: true,
      index: true,
    },
    stripeCustomerId: {
      type: String,
      trim: true,
      sparse: true,
      index: true,
    },
    nextBillingDate: {
      type: Date,
      index: true,
    },
    tour: {
      type: Schema.Types.ObjectId,
      ref: "Tour",
      required: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: function (doc, ret: any) {
        ret.id = ret._id?.toString() || doc._id?.toString() || doc.id;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
    toObject: {
      virtuals: true,
      transform: function (doc, ret: any) {
        ret.id = ret._id?.toString() || doc._id?.toString() || doc.id;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  },
);


bookingSchema.index({ tenant: 1 });
bookingSchema.index({ landlord: 1 });
bookingSchema.index({ property: 1 });
bookingSchema.index({ status: 1 });
bookingSchema.index({ createdAt: -1 });

export const Booking =
  models.Booking || model<IBookingDocument>("Booking", bookingSchema);
