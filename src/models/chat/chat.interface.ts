
import { Document, Types } from "mongoose";

export interface IConversation extends Document {
  participants: Types.ObjectId[];
  lastMessage?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface IMessage extends Document {
  conversationId: Types.ObjectId;
  sender: Types.ObjectId;
  text: string;
  image?: string;
  isRead: boolean;
  createdAt: Date;
}

export interface ICreateMessageRequest {
  recipientId: string;
  text: string;
  image?: string;
}
