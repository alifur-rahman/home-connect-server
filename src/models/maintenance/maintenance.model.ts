

import { model, models, Schema } from "mongoose";
import { IMaintenanceRequest } from "./maintenance.interface";

const MaintenanceRequestSchema = new Schema<IMaintenanceRequest>(
  {
    propertyId: {
      type: Schema.Types.ObjectId,
      ref: "Property",
      required: [true, "Property ID is required"],
      index: true,
    },
    tenantId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Tenant ID is required"],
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
      minlength: [5, "Title must be at least 5 characters"],
      maxlength: [200, "Title cannot exceed 200 characters"],
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      minlength: [20, "Description must be at least 20 characters"],
      maxlength: [2000, "Description cannot exceed 2000 characters"],
    },
    category: {
      type: String,
      enum: {
        values: [
          "plumbing",
          "electrical",
          "hvac",
          "appliances",
          "structural",
          "pest_control",
          "cleaning",
          "other",
        ],
        message: "Invalid maintenance category",
      },
      required: [true, "Category is required"],
      index: true,
    },
    priority: {
      type: String,
      enum: {
        values: ["urgent", "medium", "low"],
        message: "Priority must be urgent, medium, or low",
      },
      default: "medium",
      index: true,
    },
    status: {
      type: String,
      enum: {
        values: ["reported", "in_progress", "completed", "cancelled"],
        message: "Invalid status",
      },
      default: "reported",
      index: true,
    },
    images: {
      type: [String],
      default: [],
      validate: {
        validator: function (images: string[]) {
          return images.length <= 10;
        },
        message: "Cannot upload more than 10 images",
      },
    },
    estimatedCost: {
      type: Number,
      min: [0, "Estimated cost cannot be negative"],
      default: undefined,
    },
    completionDate: {
      type: Date,
      default: undefined,
    },
    assignedVendorId: {
      type: Schema.Types.ObjectId,
      ref: "Vendor",
      required: false,
      index: true,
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


MaintenanceRequestSchema.index({ propertyId: 1, status: 1 });
MaintenanceRequestSchema.index({ tenantId: 1, status: 1 });
MaintenanceRequestSchema.index({ landlordId: 1, status: 1 });
MaintenanceRequestSchema.index({ category: 1, priority: 1 });

MaintenanceRequestSchema.index({ createdAt: -1 });


MaintenanceRequestSchema.pre("save", function (next) {
  if (this.isModified("status") && this.status === "completed" && !this.completionDate) {
    this.completionDate = new Date();
  }

  if (
    this.isModified("status") &&
    this.status !== "completed" &&
    this.completionDate
  ) {
    this.completionDate = undefined;
  }
  next();
});

export const MaintenanceRequest =
  models.MaintenanceRequest ||
  model<IMaintenanceRequest>("MaintenanceRequest", MaintenanceRequestSchema);

