

import { model, models, Schema } from "mongoose";
import {
  INotificationDocument,
  NotificationType,
} from "./notification.interface";

const notificationTypes: NotificationType[] = [
  "message",
  "booking",
  "payment",
  "property",
  "maintenance",
  "system",
];

const NotificationSchema = new Schema<INotificationDocument>(
  {
    recipient: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Recipient ID is required"], 
      index: true,
    },
    sender: {
      type: Schema.Types.ObjectId,
      ref: "User", 
    },
    type: {
      type: String,
      enum: {
        values: notificationTypes,
        message: "Invalid notification type",
      },
      required: [true, "Notification type is required"],
    },
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      maxlength: [200, "Title cannot exceed 200 characters"],
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: [1000, "Message cannot exceed 1000 characters"],
    },
    link: {
      type: String,
    },
    data: {
      type: Schema.Types.Mixed,
      default: {},
    },
    unsubscribeToken: {
      type: String,
      unique: true,
      required: true,
    },
    deviceInfo: String,
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
    readAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        ret.id = ret._id;
        if ("_id" in ret) {
          delete (ret as Record<string, unknown>)._id;
        }
        if ("__v" in ret) {
          delete (ret as Record<string, unknown>).__v;
        }
        return ret;
      },
    },
  },
);



NotificationSchema.index({ userId: 1, createdAt: -1 });

NotificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });

NotificationSchema.index(
  { createdAt: 1 },
  { expireAfterSeconds: 90 * 24 * 60 * 60 },
);

export const Notification =
  models.Notification ||
  model<INotificationDocument>("Notification", NotificationSchema);
