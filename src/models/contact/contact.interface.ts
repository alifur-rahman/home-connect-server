
import { Document } from "mongoose";

export interface IContact extends Document {
  fullName: string;
  email: string;
  phone?: string;
  type: "rent" | "buy" | "sell" | "landlord" | "support" | "partnership" | "other";
  propertyId?: string;
  message: string;
  source?: string;
  pathname?: string;
  status: "new" | "read" | "replied" | "archived";
  createdAt: Date;
  updatedAt: Date;
}
