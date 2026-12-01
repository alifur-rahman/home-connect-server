import { Document, Types } from 'mongoose';

export enum InquiryStatus {
  PENDING = 'pending',
  RESPONDED = 'responded', 
  ACCEPTED = 'accepted',   
  REJECTED = 'rejected',   
  COUNTERED = 'countered'  
}

export interface IInquiry extends Document {
  buyer: Types.ObjectId;
  seller: Types.ObjectId;
  property: Types.ObjectId;
  type: 'general' | 'offer';
  offeredPrice?: number;
  message: string;
  status: InquiryStatus;
  createdAt: Date;
  updatedAt: Date;
}
