

import { model, models, Schema, Types } from "mongoose";
import { IPaymentMethod } from "./paymentMethod.interface";

const PaymentMethodSchema = new Schema<IPaymentMethod>(
  {
    name: {
      type: String,
      required: [true, "Payment method name is required"],
      trim: true,
      unique: true,
      minlength: [2, "Name must be at least 2 characters"],
      maxlength: [100, "Name cannot exceed 100 characters"],
    },
    type: {
      type: String,
      enum: {
        values: ["card", "mobile_banking", "bank_transfer", "digital_wallet", "other"],
        message: "Invalid payment method type",
      },
      required: [true, "Payment method type is required"],
      index: true,
    },
    configurationDetails: {
      type: Schema.Types.Mixed,
      default: {},
    },
    isLive: {
      type: Boolean,
      default: false,
      index: true,
    },
    displayOrder: {
      type: Number,
      default: 0,
      min: [0, "Display order cannot be negative"],
    },
    icon: {
      type: String,
      trim: true,
      validate: {
        validator: function (url: string | undefined) {
          if (!url) return true; 
          return /^https?:\/\/.+/.test(url) || url.startsWith("/");
        },
        message: "Icon must be a valid URL or path",
      },
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, "Description cannot exceed 500 characters"],
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: function (doc, ret) {
        ret.id = ret._id.toString();
        if ("_id" in ret) {
          delete (ret as any)._id;
        }
        if ("__v" in ret) {
          delete (ret as any).__v;
        }
        
        if (ret.configurationDetails) {
          delete ret.configurationDetails;
        }
        return ret;
      },
    },
    toObject: {
      virtuals: true,
      transform: function (doc, ret) {
        ret.id = ret._id.toString();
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


PaymentMethodSchema.index({ isLive: 1, displayOrder: 1 });
PaymentMethodSchema.index({ type: 1, isLive: 1 });

export const PaymentMethod =
  models.PaymentMethod ||
  model<IPaymentMethod>("PaymentMethod", PaymentMethodSchema);

