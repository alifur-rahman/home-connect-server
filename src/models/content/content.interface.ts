import { Document } from "mongoose";

export interface IContentItem {
  label?: string; 
  value?: string; 
  image?: string; 
  icon?: string; 
  description?: string;
  order?: number;
  isActive?: boolean;
  meta?: Map<string, any>; 
}

export interface IContent extends Document {
  slug: string; 
  type: "navigation" | "section" | "page";
  title?: string; 
  subtitle?: string; 
  items: IContentItem[];
  createdBy: string; 
  updatedBy: string; 
  createdAt: Date;
  updatedAt: Date;
}

export interface IUpdateContentRequest {
  title?: string;
  subtitle?: string;
  items?: IContentItem[];
}
