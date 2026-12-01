

import { model, models, Schema } from "mongoose";
import { IPaymentDocument } from "./payment.interface";

const PaymentSchema = new Schema<IPaymentDocument>(
  {

    booking: {
      type: Schema.Types.ObjectId,
      ref: "Booking",
      required: [true, "Booking reference is required"],
    },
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


    type: {
      type: String,
      enum: {
        values: ["rent", "security_deposit", "booking", "maintenance"],
        message: "Invalid payment type",
      },
      required: [true, "Payment type is required"],
    },
    amount: {
      type: Number,
      required: [true, "Amount is required"],
      min: [0, "Amount cannot be negative"],
    },
    currency: {
      type: String,
      default: "USD",
      maxlength: [3, "Currency code cannot exceed 3 characters"],
    },
    status: {
      type: String,
      enum: {
        values: [
          "pending",
          "processing",
          "paid",
          "failed",
          "refunded",
          "cancelled",
        ],
        message: "Invalid payment status",
      },
      default: "pending",
    },
    method: {
      type: String,
      enum: {
        values: ["card", "bank_transfer", "cash", "other"],
        message: "Invalid payment method",
      },
      default: "card",
    },

    // Commission fields
    marketplaceCommission: {
      type: Number,
      default: 0,
    },
    commissionPercentage: {
      type: Number,
      default: 0,
    },
    netToLandlord: {
      type: Number,
      default: 0,
    },


    stripePaymentIntentId: {
      type: String,
      sparse: true,
    },
    stripeSessionId: {
      type: String,
      sparse: true,
    },
    stripeChargeId: {
      type: String,
      sparse: true,
    },


    rentMonth: {
      type: Date,
      required: function (this: IPaymentDocument): boolean {
        return this.type === "rent";
      },
    },
    dueDate: {
      type: Date,
    },
    paidAt: {
      type: Date,
    },
    lateFee: {
      type: Number,
      default: 0,
      min: [0, "Late fee cannot be negative"],
    },
    isLate: {
      type: Boolean,
      default: false,
    },


    transactionId: {
      type: String,
      unique: true,
      sparse: true,
    },
    receiptUrl: {
      type: String,
    },
    notes: {
      type: String,
      maxlength: [500, "Notes cannot exceed 500 characters"],
    },


    escrowStatus: {
      type: String,
      enum: {
        values: ["not_applicable", "held", "released", "disputed", "refunded"],
        message: "Invalid escrow status",
      },
      default: "not_applicable",
    },
    escrowHoldStartedAt: {
      type: Date,
    },
    escrowReleaseDate: {
      type: Date,
    },
    escrowReleasedAt: {
      type: Date,
    },
    escrowDisputeReason: {
      type: String,
      maxlength: [1000, "Dispute reason cannot exceed 1000 characters"],
    },
    escrowDisputedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: function (_doc, ret) {
        (ret as Record<string, unknown>).id = ret._id;
        if ("_id" in ret) {
          delete (ret as any)._id;
        }
        if ("__v" in ret) {
          delete (ret as any).__v;
        }
        return ret;
      },
    },
  }
);


PaymentSchema.index({ booking: 1 });
PaymentSchema.index({ property: 1 });
PaymentSchema.index({ tenant: 1 });
PaymentSchema.index({ landlord: 1 });
PaymentSchema.index({ type: 1, status: 1 });
PaymentSchema.index({ rentMonth: 1 });
PaymentSchema.index({ dueDate: 1 });
PaymentSchema.index({ status: 1, createdAt: -1 });
PaymentSchema.index({ stripePaymentIntentId: 1 }, { sparse: true });

PaymentSchema.index({ escrowStatus: 1 });
PaymentSchema.index({ escrowReleaseDate: 1, escrowStatus: 1 });
PaymentSchema.index({ escrowStatus: 1, paidAt: 1 });


PaymentSchema.pre("save", function (next) {

  if (!this.transactionId) {
    const timestamp = Date.now().toString(36);
    const randomStr = Math.random().toString(36).substring(2, 8);
    this.transactionId = `PAY-${timestamp}-${randomStr}`.toUpperCase();
  }


  if (this.dueDate && this.status === "pending") {
    this.isLate = new Date() > this.dueDate;
  }


  if (this.isModified("status") && this.status === "paid" && !this.paidAt) {
    this.paidAt = new Date();
  }

  next();
});


PaymentSchema.statics.findByTenant = function (tenantId: string) {
  return this.find({ tenant: tenantId })
    .populate("booking", "checkIn checkOut")
    .populate("property", "title address")
    .sort({ createdAt: -1 });
};


PaymentSchema.statics.findByLandlord = function (landlordId: string) {
  return this.find({ landlord: landlordId })
    .populate("booking", "checkIn checkOut")
    .populate("property", "title address")
    .populate("tenant", "name email")
    .sort({ createdAt: -1 });
};


PaymentSchema.statics.findOverdue = function () {
  return this.find({
    status: "pending",
    dueDate: { $lt: new Date() },
  })
    .populate("booking")
    .populate("property", "title address")
    .populate("tenant", "name email")
    .sort({ dueDate: 1 });
};


PaymentSchema.statics.findUpcoming = function (days: number = 30) {
  const now = new Date();
  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + days);

  return this.find({
    status: "pending",
    dueDate: { $gte: now, $lte: futureDate },
  })
    .populate("property", "title address")
    .sort({ dueDate: 1 });
};

export const Payment =
  models.Payment || model<IPaymentDocument>("Payment", PaymentSchema);
export default Payment;
