import { Document, Types } from "mongoose";

export interface ITour extends Document {
  user: Types.ObjectId;
  property: Types.ObjectId;
  landlord: Types.ObjectId;
  preferredDate: Date;
  status: "pending" | "approved" | "rejected" | "completed" | "cancelled";
  notes?: string;
  landlordNotes?: string;
  
  cancellationReason?: string;
  cancellationBy?: 'tenant' | 'landlord';
  feedback?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ICreateTourRequest {
  propertyId: string;
  preferredDate: Date;
  notes?: string;
}
