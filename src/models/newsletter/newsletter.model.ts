
import { model, models, Schema } from "mongoose";
import { IMailLog, ISubscriber } from "./newsletter.interface";

const SubscriberSchema = new Schema<ISubscriber>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      match: [
        /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
        "Please fill a valid email address",
      ],
    },
    status: {
      type: String,
      enum: ["active", "unsubscribed"],
      default: "active",
    },
    unsubscribeToken: {
      type: String,
      unique: true,
      required: true,
    },
    deviceInfo: String,
  },
  {
    timestamps: true,
  }
);

const MailLogSchema = new Schema<IMailLog>(
  {
    subject: { type: String, required: true },
    content: { type: String, required: true },
    recipientCount: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["sent", "failed", "partial"],
      default: "sent",
    },
    sentBy: { type: String, required: true }, 
  },
  {
    timestamps: true,
  }
);

export const Subscriber = models.Subscriber || model<ISubscriber>("Subscriber", SubscriberSchema);
export const MailLog = models.MailLog || model<IMailLog>("MailLog", MailLogSchema);
