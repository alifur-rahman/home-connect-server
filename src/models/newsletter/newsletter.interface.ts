
import { Document } from "mongoose";

export interface ISubscriber extends Document {
  email: string;
  status: "active" | "unsubscribed";
  unsubscribeToken: string; 
  deviceInfo?: string; 
  createdAt: Date;
  updatedAt: Date;
}

export interface IMailLog extends Document {
  subject: string;
  content: string; 
  recipientCount: number;
  status: "sent" | "failed" | "partial";
  sentBy: string; 
  createdAt: Date;
}

export interface IBulkEmailRequest {
  subject: string;
  content: string;
  testEmail?: string; 
}
