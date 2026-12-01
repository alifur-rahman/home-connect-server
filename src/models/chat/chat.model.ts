
import { model, models, Schema } from "mongoose";
import { IMessage } from "./chat.interface";

const MessageSchema = new Schema<IMessage>(
  {
    conversationId: { type: Schema.Types.ObjectId, ref: "Conversation", required: true, index: true },
    sender: { type: Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String, required: true },
    image: { type: String },
    status: {
      type: String,
      enum: ["sent", "delivered", "read"],
      default: "sent",
    },
    
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true } 
);


MessageSchema.index({ conversationId: 1, createdAt: -1 });

export const Message = models.Message || model<IMessage>("Message", MessageSchema);
