

import { model, models, Schema, Types } from "mongoose";
import { IExpense } from "./expense.interface";

const ExpenseSchema = new Schema<IExpense>(
  {
    propertyId: {
      type: Schema.Types.ObjectId,
      ref: "Property",
      required: [true, "Property ID is required"],
      index: true,
    },
    landlordId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Landlord ID is required"],
      index: true,
    },
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      minlength: [3, "Title must be at least 3 characters"],
      maxlength: [200, "Title cannot exceed 200 characters"],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, "Description cannot exceed 1000 characters"],
    },
    amount: {
      type: Number,
      required: [true, "Amount is required"],
      min: [0, "Amount cannot be negative"],
    },
    currency: {
      type: String,
      default: "BDT",
      enum: {
        values: ["BDT", "USD", "EUR", "GBP"],
        message: "Invalid currency",
      },
    },
    category: {
      type: String,
      enum: {
        values: [
          "tax",
          "utility",
          "maintenance",
          "renovation",
          "marketing",
          "insurance",
          "legal",
          "management",
          "other",
        ],
        message: "Invalid expense category",
      },
      required: [true, "Category is required"],
      index: true,
    },
    dateIncurred: {
      type: Date,
      required: [true, "Date incurred is required"],
      index: true,
    },
    attachmentURL: {
      type: String,
      trim: true,
      validate: {
        validator: function (url: string | undefined) {
          if (!url) return true; 
          return /^https?:\/\/.+/.test(url);
        },
        message: "Attachment URL must be a valid HTTP/HTTPS URL",
      },
    },
    isRecurring: {
      type: Boolean,
      default: false,
      index: true,
    },
    
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
    deletedAt: {
      type: Date,
    },
    deletedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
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


ExpenseSchema.index({ propertyId: 1, dateIncurred: -1 });
ExpenseSchema.index({ landlordId: 1, dateIncurred: -1 });
ExpenseSchema.index({ category: 1, dateIncurred: -1 });
ExpenseSchema.index({ isDeleted: 1, dateIncurred: -1 });
ExpenseSchema.index({ landlordId: 1, isDeleted: 1 });

export const Expense =
  models.Expense || model<IExpense>("Expense", ExpenseSchema);

