
import { Document, Types } from "mongoose";

export interface IOrderPreferences {
  
  preferredLocations?: string[]; 
  city?: string;
  neighborhood?: string;
  
  
  propertyType?: "apartment" | "house" | "condo" | "villa" | "townhouse" | "studio" | "land" | "commercial";
  bedrooms?: number;
  bathrooms?: number;
  minArea?: number;
  maxArea?: number;
  areaUnit?: "sqft" | "sqm" | "acres" | "hectares";
  
  
  minBudget?: number;
  maxBudget?: number;
  currency?: string;
  
  
  furnished?: boolean;
  petFriendly?: boolean;
  parking?: boolean;
  amenities?: string[];
  moveInDate?: Date;
  specialRequirements?: string;
}

export interface IOrderPackage {
  packageId: string;
  packageName: string;
  price: number;
  currency: string;
  features: string[];
  duration: number; 
}

export interface IOrderHome extends Document {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  listingType: "rent" | "sale" | "both";
  
  
  preferences: IOrderPreferences;
  package: IOrderPackage;
  
  
  status: "pending" | "accepted" | "in_progress" | "completed" | "refunded" | "cancelled";
  paymentStatus: "pending" | "paid" | "failed" | "refunded";
  
  
  assignedTo?: Types.ObjectId; 
  assignedAt?: Date;
  response?: string; 
  respondedAt?: Date;
  
  
  orderDate: Date;
  deadline: Date; 
  completedAt?: Date;
  
  
  suggestions: Types.ObjectId[]; 
  suggestionsAddedAt?: Date;
  
  
  refundEligible: boolean;
  refundRequested?: boolean;
  refundRequestedAt?: Date;
  refundProcessed?: boolean;
  refundProcessedAt?: Date;
  refundAmount?: number;
  
  
  paymentIntentId?: string;
  paymentMethod?: string;
  transactionId?: string;
  
  
  notes?: string;
  cancellationReason?: string;
  
  createdAt: Date;
  updatedAt: Date;
}

export interface ICreateOrderHomeRequest {
  listingType: "rent" | "sale" | "both";
  preferences: IOrderPreferences;
  packageId: string;
  paymentMethod?: string;
  notes?: string;
}

export interface IUpdateOrderStatusRequest {
  status: "pending" | "accepted" | "in_progress" | "completed" | "refunded" | "cancelled";
  notes?: string;
}

export interface IRespondToOrderRequest {
  response: string;
  suggestions?: string[]; 
}

export interface IRequestRefundRequest {
  reason?: string;
}

