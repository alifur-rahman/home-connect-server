

import { Document, Types } from "mongoose";


export type KnowledgeBaseCategory =
  | "general"
  | "booking"
  | "payment"
  | "property"
  | "account"
  | "technical";


export type FAQCategory =
  | "general"
  | "booking"
  | "payment"
  | "property"
  | "account";


export type GuideCategory =
  | "getting-started"
  | "booking"
  | "payment"
  | "property"
  | "account";


export type TargetAudience = "tenant" | "landlord" | "all";


export interface IKnowledgeBaseArticle {
  title: string;
  content: string;
  category: KnowledgeBaseCategory;
  tags: string[];
  views: number;
  isPublished: boolean;
  createdBy: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}


export interface IKnowledgeBaseArticleDocument
  extends IKnowledgeBaseArticle,
  Document {
  _id: Types.ObjectId;
}


export interface IFAQ {
  question: string;
  answer: string;
  category: FAQCategory;
  order: number;
  isPublished: boolean;
  views: number;
  createdBy: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}


export interface IFAQDocument extends IFAQ, Document {
  _id: Types.ObjectId;
}


export interface IUserGuide {
  title: string;
  description?: string;
  content: string;
  category: GuideCategory;
  targetAudience: TargetAudience;
  isPublished: boolean;
  views: number;
  createdBy: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}


export interface IUserGuideDocument extends IUserGuide, Document {
  _id: Types.ObjectId;
}


export interface ICreateKnowledgeBaseArticleRequest {
  title: string;
  content: string;
  category: KnowledgeBaseCategory;
  tags?: string[];
  isPublished?: boolean;
}


export interface IUpdateKnowledgeBaseArticleRequest {
  title?: string;
  content?: string;
  category?: KnowledgeBaseCategory;
  tags?: string[];
  isPublished?: boolean;
}


export interface ICreateFAQRequest {
  question: string;
  answer: string;
  category: FAQCategory;
  order?: number;
  isPublished?: boolean;
}


export interface IUpdateFAQRequest {
  question?: string;
  answer?: string;
  category?: FAQCategory;
  order?: number;
  isPublished?: boolean;
}


export interface ICreateUserGuideRequest {
  title: string;
  description?: string;
  content: string;
  category: GuideCategory;
  targetAudience?: TargetAudience;
  isPublished?: boolean;
}


export interface IUpdateUserGuideRequest {
  title?: string;
  description?: string;
  content?: string;
  category?: GuideCategory;
  targetAudience?: TargetAudience;
  isPublished?: boolean;
}


export interface IGetSupportContentOptions {
  page?: number;
  limit?: number;
  category?: string;
  search?: string;
  isPublished?: boolean;
}



export interface ISupportTicket {
  subject: string;
  description: string;
  user: Types.ObjectId;
  status: "open" | "in_progress" | "resolved" | "closed";
  priority: "low" | "medium" | "high" | "urgent";
  category: string;
  images: string[];
  assignedTo?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface ISupportTicketDocument extends ISupportTicket, Document {
  _id: Types.ObjectId;
}

export interface ICreateTicketRequest {
  subject: string;
  description: string;
  category: string;
  priority?: "low" | "medium" | "high" | "urgent";
  images?: string[];
}

export interface IUpdateTicketRequest {
  status?: "open" | "in_progress" | "resolved" | "closed";
  priority?: "low" | "medium" | "high" | "urgent";
  assignedTo?: string;
}

export interface IGetTicketsOptions {
  page?: number;
  limit?: number;
  status?: string;
  priority?: string;
  category?: string;
  search?: string;
  userId?: string;
  assignedTo?: string;
}

export interface IKnowledgeBaseArticleResponse {
  id: string;
  title: string;
  content: string;
  category: KnowledgeBaseCategory;
  tags: string[];
  views: number;
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface IFAQResponse {
  id: string;
  question: string;
  answer: string;
  category: FAQCategory;
  order: number;
  isPublished: boolean;
  views: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface IUserGuideResponse {
  id: string;
  title: string;
  description?: string;
  content: string;
  category: GuideCategory;
  targetAudience: TargetAudience;
  isPublished: boolean;
  views: number;
  createdAt: Date;
  updatedAt: Date;
}

