
import { model, models, Schema } from "mongoose";
import { IConversation } from "./chat.interface";

const ConversationSchema = new Schema<IConversation>(
  {
    participants: [{ type: Schema.Types.ObjectId, ref: "User" }],
    lastMessage: { type: Schema.Types.ObjectId, ref: "Message" },
  },
  { timestamps: true }
);

export const Conversation = models.Conversation || model<IConversation>("Conversation", ConversationSchema);
