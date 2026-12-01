

import { Document, Types } from "mongoose";
import {
  IMaintenanceFilters,
  IMaintenanceRequest,
  IMaintenanceRequestResponse
} from "../maintenance/maintenance.interface";


export { IMaintenanceFilters, IMaintenanceRequest, IMaintenanceRequestResponse };




export type TActivityAction =
  | "user_registered"
  | "user_login"
  | "property_created"
  | "property_updated"
  | "property_deleted"
  | "property_liked"
  | "property_viewed"
  | "maintenance_requested"
  | "maintenance_status_changed"
  | "rent_payment_received"
  | "message_sent";

export interface IActivity extends Document {
  user: Types.ObjectId;
  action: TActivityAction;
  message: string;
  entityId: Types.ObjectId;
  entityModel: "Property" | "User" | "MaintenanceRequest" | "Payment";
  read: boolean;
  readBy?: Types.ObjectId; 
  readAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface IActivityResponse {
  id: string;
  user: {
    id: string;
    name: string;
    avatar?: string;
  };
  action: TActivityAction;
  message: string;
  entityId: string;
  entityModel: "Property" | "User" | "MaintenanceRequest" | "Payment";
  read: boolean;
  readAt?: string;
  createdAt: string;
}




export interface IDashboardStats {
  totalProperties: number;
  totalPropertiesForRent: number;
  totalPropertiesForSale: number;
  occupiedProperties: number;
  totalUsers: number;
  totalLandlords: number;
  pendingMaintenance: number;
  totalRevenue: number;
  
  totalBookings?: number;
  pendingBookings?: number;
  activeTenants?: number;
}

export interface IDashboardOverviewResponse {
  stats: IDashboardStats;
  recentActivity: IActivityResponse[];
  pendingMaintenanceRequests: IMaintenanceRequestResponse[];
}
