

import { Document, Types } from "mongoose";


export type PaymentType =
  | "rent"
  | "security_deposit"
  | "booking"
  | "maintenance";
export type PaymentStatus =
  | "pending"
  | "processing"
  | "paid"
  | "failed"
  | "refunded"
  | "cancelled";
export type PaymentMethod = "card" | "bank_transfer" | "cash" | "other";


export type EscrowStatus =
  | "not_applicable"
  | "held"
  | "released"
  | "disputed"
  | "refunded";


export interface IPayment {

  booking: Types.ObjectId;
  property: Types.ObjectId;
  tenant: Types.ObjectId;
  landlord: Types.ObjectId;


  type: PaymentType;
  amount: number;
  currency: string;
  status: PaymentStatus;
  status: PaymentStatus;
  method: PaymentMethod;

  // Commission fields
  marketplaceCommission?: number;
  commissionPercentage?: number;
  netToLandlord?: number;

  stripePaymentIntentId?: string;
  stripeSessionId?: string;
  stripeChargeId?: string;


  rentMonth?: Date;
  dueDate?: Date;
  paidAt?: Date;
  lateFee?: number;
  isLate?: boolean;


  transactionId?: string;
  receiptUrl?: string;
  notes?: string;


  escrowStatus: EscrowStatus;
  escrowHoldStartedAt?: Date;
  escrowReleaseDate?: Date;
  escrowReleasedAt?: Date;
  escrowDisputeReason?: string;
  escrowDisputedAt?: Date;


  createdAt?: Date;
  updatedAt?: Date;
}


export type IPaymentDocument = Document<unknown, {}, IPayment> &
  IPayment & {
    _id: Types.ObjectId;
  };


export interface ICreateRentPaymentRequest {
  bookingId: string;
  amount: number;
  rentMonth: Date;
  method?: PaymentMethod;
  notes?: string;
}

export interface ICreatePaymentIntentRequest {
  bookingId: string;
  amount: number;
  returnUrl: string;
}


export interface IPaymentResponse {
  id: string;
  booking: {
    id: string;
    property: {
      id: string;
      title: string;
      address: string;
    };
    tenant: {
      id: string;
      name: string;
    };
    landlord: {
      id: string;
      name: string;
    };
  };
  type: PaymentType;
  amount: number;
  currency: string;
  status: PaymentStatus;
  method: PaymentMethod;
  rentMonth?: string;
  dueDate?: string;
  paidAt?: string;
  lateFee?: number;
  isLate: boolean;
  receiptUrl?: string;
  createdAt: string;
}


export interface IPaymentFilters {
  type?: PaymentType;
  status?: PaymentStatus;
  bookingId?: string;
  propertyId?: string;
  tenantId?: string;
  landlordId?: string;
  startDate?: Date;
  endDate?: Date;
  page?: number;
  limit?: number;
}


export interface IPaymentSummary {
  totalPaid: number;
  totalPending: number;
  totalOverdue: number;
  paymentCount: number;
  onTimePayments: number;
  latePayments: number;
}

export interface ILandlordEarnings {
  totalEarnings: number;
  pendingPayments: number;
  thisMonthEarnings: number;
  lastMonthEarnings: number;
  breakdown: {
    rent: number;
    securityDeposits: number;
    lateFees: number;
  };
  recentPayments: IPaymentResponse[];
}

export interface IUpcomingPayment {
  id: string;
  bookingId: string;
  property: {
    id: string;
    title: string;
    address: string;
  };
  amount: number;
  dueDate: string;
  rentMonth: string;
  daysUntilDue: number;
  isOverdue: boolean;
}

export interface IMonthlyPaymentSummary {
  month: string;
  monthLabel: string;
  totalPaid: number;
  totalDue: number;
  totalLateFees: number;
  paidCount: number;
  pendingCount: number;
  overdueCount: number;
}
