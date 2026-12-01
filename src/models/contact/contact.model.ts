
import { Schema, model } from "mongoose";
import { IContact } from "./contact.interface";

const contactSchema = new Schema<IContact>(
  {
    fullName: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String },
    type: {
      type: String,
      enum: ["rent", "buy", "sell", "landlord", "support", "partnership", "other"],
      required: true,
    },
    propertyId: { type: String },
    message: { type: String, required: true },
    source: { type: String },
    pathname: { type: String },
    status: {
      type: String,
      enum: ["new", "read", "replied", "archived"],
      default: "new",
    },
  },
  {
    timestamps: true,
  }
);

export const Contact = model<IContact>("Contact", contactSchema);
