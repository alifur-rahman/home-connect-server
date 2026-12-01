

import { Document, Types } from "mongoose";


export type NotificationType =
  | "message" 
  | "booking" 
  | "payment" 
  | "property" 
  | "maintenance" 
  | "system"; 


export interface INotification {
  recipient: Types.ObjectId; 
  sender: Types.ObjectId; 
  type: NotificationType;
  title: string; 
  message: string; 
  link?: string; 
  data?: Record<string, unknown>; 
  isRead: boolean;
  readAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}


export interface INotificationDocument extends INotification, Document {
  _id: Types.ObjectId;
}


export interface ICreateNotificationRequest {
  recipient: string; 
  sender?: string; 
  type: NotificationType;
  title: string;
  message: string;
  link?: string;
  data?: Record<string, unknown>;
}


export interface INotificationResponse {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  data?: Record<string, unknown>;
  isRead: boolean;
  readAt?: Date;
  createdAt: Date;
}


export interface IGetNotificationsOptions {
  page?: number;
  limit?: number;
  unreadOnly?: boolean;
  type?: NotificationType;
}


export interface INotificationStats {
  total: number;
  unread: number;
  byType: Record<NotificationType, number>;
}
