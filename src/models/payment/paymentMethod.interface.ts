

import { Document, Types } from "mongoose";


export type PaymentMethodType =
  | "card"
  | "mobile_banking"
  | "bank_transfer"
  | "digital_wallet"
  | "other";


export interface IPaymentMethod extends Document {
  _id: Types.ObjectId;
  name: string;
  type: PaymentMethodType;
  configurationDetails?: Record<string, any>; 
  isLive: boolean;
  displayOrder?: number; 
  icon?: string; 
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}


export interface ICreatePaymentMethod {
  name: string;
  type: PaymentMethodType;
  configurationDetails?: Record<string, any>;
  isLive?: boolean;
  displayOrder?: number;
  icon?: string;
  description?: string;
}


export interface IUpdatePaymentMethod {
  name?: string;
  type?: PaymentMethodType;
  configurationDetails?: Record<string, any>;
  isLive?: boolean;
  displayOrder?: number;
  icon?: string;
  description?: string;
}


export interface IPaymentMethodResponse {
  id: string;
  name: string;
  type: PaymentMethodType;
  isLive: boolean;
  displayOrder?: number;
  icon?: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

