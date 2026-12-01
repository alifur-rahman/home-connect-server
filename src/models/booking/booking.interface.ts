
import { Types } from "mongoose";

export interface IDocument {
  name: string;
  type: string;
  url: string;
}

export interface IBooking {
  _id?: Types.ObjectId;
  property: Types.ObjectId;
  tenant: Types.ObjectId;
  landlord: Types.ObjectId;
  checkIn: Date;
  checkOut: Date;
  totalDays: number;
  totalAmount: number;
  advanceAmount?: number;
  securityDeposit: number;

  status: "pending" | "approved" | "confirmed" | "cancelled" | "completed";
  paymentStatus: "pending" | "paid" | "failed" | "refunded";
  paymentIntentId?: string;
  stripeSessionId?: string;
  cancellationReason?: string;
  specialRequests?: string;
  documents?: IDocument[];
  leaseDurationInMonths?: number;
  leaseDocumentURL?: string;

  isRecurringPayment?: boolean;
  stripeSubscriptionId?: string;
  stripeCustomerId?: string;
  nextBillingDate?: Date;
  tour?: Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface ICreateBookingRequest {
  propertyId: string;
  checkIn: Date;
  checkOut: Date;
  specialRequests?: string;
  leaseDurationInMonths?: number;
  documents?: Array<{ name: string; type: string; url: string }>;
  leaseDocumentURL?: string;
  setupRecurringPayment?: boolean;
  tourId?: string;
}

export interface IBookingPayment {
  bookingId: string;
  paymentMethod: "card";
  returnUrl: string;
}
