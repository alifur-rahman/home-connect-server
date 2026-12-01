

import { model, models, Schema } from "mongoose";
import { IActivity } from "./dashboard.interface";




const ActivitySchema = new Schema<IActivity>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    action: {
      type: String,
      required: true,
      index: true,
    },
    message: {
      type: String,
      required: true,
    },
    entityId: {
      type: Schema.Types.ObjectId,
      required: true,
    },
    entityModel: {
      type: String,
      required: true,
      enum: ["Property", "User", "MaintenanceRequest", "Payment"],
    },
    read: {
      type: Boolean,
      default: false,
      index: true,
    },
    readBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      sparse: true,
    },
    readAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  },
);


ActivitySchema.index({ user: 1, read: 1, createdAt: -1 });

export const Activity =
  models.Activity || model<IActivity>("Activity", ActivitySchema);


