
import { Document, Schema, Types, model, models } from "mongoose";
import { IOrderHome } from "./order-home.interface";

export type IOrderHomeDocument = Document<unknown, {}, IOrderHome> &
  IOrderHome & {
    _id: Types.ObjectId;
  };

const OrderPreferencesSchema = new Schema(
  {
    preferredLocations: [String],
    city: String,
    neighborhood: String,
    propertyType: {
      type: String,
      enum: ["apartment", "house", "condo", "villa", "townhouse", "studio", "land", "commercial"],
    },
    bedrooms: Number,
    bathrooms: Number,
    minArea: Number,
    maxArea: Number,
    areaUnit: {
      type: String,
      enum: ["sqft", "sqm", "acres", "hectares"],
    },
    minBudget: Number,
    maxBudget: Number,
    currency: {
      type: String,
      default: "BDT",
    },
    furnished: Boolean,
    petFriendly: Boolean,
    parking: Boolean,
    amenities: [String],
    moveInDate: Date,
    specialRequirements: String,
  },
  { _id: false }
);

const OrderPackageSchema = new Schema(
  {
    packageId: {
      type: String,
      required: true,
    },
    packageName: {
      type: String,
      required: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: "BDT",
    },
    features: [String],
    duration: {
      type: Number,
      required: true,
      default: 7, 
    },
  },
  { _id: false }
);

const OrderHomeSchema = new Schema<IOrderHomeDocument>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User is required"],
      index: true,
    },
    listingType: {
      type: String,
      enum: ["rent", "sale", "both"],
      required: [true, "Listing type is required"],
      index: true,
    },
    preferences: {
      type: OrderPreferencesSchema,
      required: true,
    },
    package: {
      type: OrderPackageSchema,
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "accepted", "in_progress", "completed", "refunded", "cancelled"],
      default: "pending",
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded"],
      default: "pending",
      index: true,
    },
    assignedTo: {
      type: Schema.Types.ObjectId,
      ref: "User",
      index: true,
    },
    assignedAt: Date,
    response: {
      type: String,
      maxlength: [5000, "Response cannot exceed 5000 characters"],
    },
    respondedAt: Date,
    orderDate: {
      type: Date,
      default: Date.now,
      required: true,
    },
    deadline: {
      type: Date,
      required: true,
      index: true,
    },
    completedAt: Date,
    suggestions: [
      {
        type: Schema.Types.ObjectId,
        ref: "Property",
      },
    ],
    suggestionsAddedAt: Date,
    refundEligible: {
      type: Boolean,
      default: false,
    },
    refundRequested: {
      type: Boolean,
      default: false,
    },
    refundRequestedAt: Date,
    refundProcessed: {
      type: Boolean,
      default: false,
    },
    refundProcessedAt: Date,
    refundAmount: {
      type: Number,
      min: 0,
    },
    paymentIntentId: String,
    paymentMethod: String,
    transactionId: String,
    notes: {
      type: String,
      maxlength: [2000, "Notes cannot exceed 2000 characters"],
    },
    cancellationReason: {
      type: String,
      maxlength: [500, "Cancellation reason cannot exceed 500 characters"],
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: function (doc, ret: any) {
        ret.id = ret._id;
        if ("_id" in ret) {
          delete ret._id;
        }
        if ("__v" in ret) {
          delete ret.__v;
        }
        return ret;
      },
    },
    toObject: {
      virtuals: true,
      transform: function (doc, ret: any) {
        ret.id = ret._id;
        if ("_id" in ret) {
          delete ret._id;
        }
        if ("__v" in ret) {
          delete ret.__v;
        }
        return ret;
      },
    },
  }
);


OrderHomeSchema.index({ user: 1, createdAt: -1 });
OrderHomeSchema.index({ status: 1, createdAt: -1 });
OrderHomeSchema.index({ assignedTo: 1, status: 1 });

OrderHomeSchema.index({ refundEligible: 1, refundRequested: 1 });


OrderHomeSchema.pre("save", function (next) {
  if (this.isNew && !this.deadline) {
    const deadlineDate = new Date(this.orderDate);
    deadlineDate.setDate(deadlineDate.getDate() + 7); 
    this.deadline = deadlineDate;
  }
  next();
});


OrderHomeSchema.methods.checkRefundEligibility = function (): boolean {
  const now = new Date();
  if (now > this.deadline && this.status !== "completed" && this.suggestions.length === 0) {
    this.refundEligible = true;
    return true;
  }
  return false;
};

export const OrderHome =
  models.OrderHome || model<IOrderHomeDocument>("OrderHome", OrderHomeSchema);

