

import { Document, Types } from "mongoose";


export type MaintenanceStatus =
  | "reported"
  | "in_progress"
  | "completed"
  | "cancelled";


export type MaintenancePriority = "urgent" | "medium" | "low";


export type MaintenanceCategory =
  | "plumbing"
  | "electrical"
  | "hvac"
  | "appliances"
  | "structural"
  | "pest_control"
  | "cleaning"
  | "other";


export interface IMaintenanceRequest extends Document {
  _id: Types.ObjectId;
  propertyId: Types.ObjectId;
  tenantId: Types.ObjectId;
  landlordId: Types.ObjectId;
  title: string;
  description: string;
  category: MaintenanceCategory;
  priority: MaintenancePriority;
  status: MaintenanceStatus;
  images?: string[];
  estimatedCost?: number;
  completionDate?: Date;

  assignedVendorId?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}


export interface ICreateMaintenanceRequest {
  propertyId: string;
  title: string;
  description: string;
  category: MaintenanceCategory;
  priority: MaintenancePriority;
  images?: string[];
}


export interface IUpdateMaintenanceRequest {
  status?: MaintenanceStatus;
  estimatedCost?: number;
  completionDate?: Date;

}


export interface IMaintenanceRequestResponse {
  id: string;
  propertyId: string;
  property: {
    id: string;
    title: string;
    address: string;
  };
  tenantId: string;
  tenant: {
    id: string;
    name: string;
    email: string;
    avatar?: string;
  };
  landlordId: string;
  landlord: {
    id: string;
    name: string;
    email: string;
  };
  title: string;
  description: string;
  category: MaintenanceCategory;
  priority: MaintenancePriority;
  status: MaintenanceStatus;
  images?: string[];
  estimatedCost?: number;
  completionDate?: string;











  assignedVendorId?: string;
  assignedVendor?: {
    id: string;
    name: string;
    serviceCategory: string;
    contactPerson: string;
    phoneNumber: string;
    email: string;
    rating: number;
    isVerified: boolean;
  };
  createdAt: string;
  updatedAt: string;
}


export interface IMaintenanceFilters {
  status?: MaintenanceStatus;
  priority?: MaintenancePriority;
  category?: MaintenanceCategory;
  propertyId?: string;
  tenantId?: string;
  landlordId?: string;
  page?: number;
  limit?: number;
  sortBy?: "createdAt" | "priority" | "status" | "completionDate";
  sortOrder?: "asc" | "desc";
}

