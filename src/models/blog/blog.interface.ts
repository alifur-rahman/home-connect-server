
import { Document, Types } from "mongoose";

export interface IBlog extends Document {
  title: string;
  slug: string;
  category: string; 
  content: string;
  thumbnail?: string; 
  images?: string[];
  tags?: string[];
  author: Types.ObjectId;
  views: number;
  isPublished: boolean;
  publishedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}
