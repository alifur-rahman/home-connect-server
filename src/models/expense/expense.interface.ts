

import { Document, Types } from "mongoose";


export type ExpenseCategory =
  | "tax"
  | "utility"
  | "maintenance"
  | "renovation"
  | "marketing"
  | "insurance"
  | "legal"
  | "management"
  | "other";


export interface IExpense extends Document {
  _id: Types.ObjectId;
  propertyId: Types.ObjectId;
  landlordId: Types.ObjectId;
  title: string;
  description?: string;
  amount: number;
  currency: string;
  category: ExpenseCategory;
  dateIncurred: Date;
  attachmentURL?: string;
  isRecurring: boolean;
  isDeleted?: boolean;
  deletedAt?: Date;
  deletedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}


export interface ICreateExpense {
  propertyId: string;
  title: string;
  description?: string;
  amount: number;
  currency?: string;
  category: ExpenseCategory;
  dateIncurred: Date;
  attachmentURL?: string;
  isRecurring?: boolean;
}


export interface IUpdateExpense {
  title?: string;
  description?: string;
  amount?: number;
  currency?: string;
  category?: ExpenseCategory;
  dateIncurred?: Date;
  attachmentURL?: string;
  isRecurring?: boolean;
}


export interface IExpenseResponse {
  id: string;
  propertyId: string;
  property: {
    id: string;
    title: string;
    address: string;
  };
  landlordId: string;
  landlord: {
    id: string;
    name: string;
    email: string;
  };
  title: string;
  description?: string;
  amount: number;
  currency: string;
  category: ExpenseCategory;
  dateIncurred: string;
  attachmentURL?: string;
  isRecurring: boolean;
  createdAt: string;
  updatedAt: string;
}


export interface IExpenseFilters {
  propertyId?: string;
  landlordId?: string;
  category?: ExpenseCategory;
  startDate?: Date;
  endDate?: Date;
  isRecurring?: boolean;
  page?: number;
  limit?: number;
  sortBy?: "dateIncurred" | "amount" | "createdAt" | "category";
  sortOrder?: "asc" | "desc";
}


export interface IExpenseSummary {
  totalExpenses: number;
  totalByCategory: Record<ExpenseCategory, number>;
  totalByProperty: Array<{
    propertyId: string;
    propertyTitle: string;
    total: number;
  }>;
  monthlyBreakdown: Array<{
    month: string;
    monthLabel: string;
    total: number;
  }>;
  recurringExpenses: number;
  dateRange: {
    startDate: string;
    endDate: string;
  };
}

