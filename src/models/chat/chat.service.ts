
import { AppError } from "../../shared/utils/AppError";
import { ICreateMessageRequest } from "./chat.interface";
import { Message } from "./chat.model";
import { Conversation } from "./conversation.model";

const createMessage = async (senderId: string, payload: ICreateMessageRequest) => {
  const { recipientId, text, image } = payload;

  if (senderId === recipientId) {
    throw new AppError("Cannot send message to yourself", 400);
  }

  
  let conversation = await Conversation.findOne({
    participants: { $all: [senderId, recipientId] },
  });

  if (!conversation) {
    conversation = await Conversation.create({
      participants: [senderId, recipientId],
    });
  }

  
  const message = await Message.create({
    conversationId: conversation._id,
    sender: senderId,
    text,
    image,
  });

  
  await Conversation.findByIdAndUpdate(conversation._id, {
    lastMessage: message._id,
    updatedAt: new Date(),
  });

  return message;
};

const getConversations = async (userId: string) => {
  const conversations = await Conversation.find({ participants: userId })
    .populate("participants", "name email profileImage")
    .populate("lastMessage")
    .sort({ updatedAt: -1 })
    .lean();

  
  const conversationsWithCount = await Promise.all(
    conversations.map(async (conv) => {
      const unreadCount = await Message.countDocuments({
        conversationId: conv._id,
        sender: { $ne: userId }, 
        status: { $ne: "read" }, 
      });
      return { ...conv, unreadCount };
    })
  );

  return conversationsWithCount;
};

const getMessages = async (conversationId: string, page = 1, limit = 20) => {
  const skip = (page - 1) * limit;

  const messages = await Message.find({ conversationId })
    .populate("sender", "name profileImage")
    .sort({ createdAt: -1 }) 
    .skip(skip)
    .limit(limit)
    .lean();

  
  
  
  

  const total = await Message.countDocuments({ conversationId });

  return {
    meta: {
      page: Number(page),
      limit: Number(limit),
      total,
      totalPage: Math.ceil(total / limit),
    },
    data: messages, 
  };
};

const getChatHistory = async (userId: string, otherUserId: string) => {
  const conversation = await Conversation.findOne({
    participants: { $all: [userId, otherUserId] },
  });
  if (!conversation) return [];
  return await getMessages(conversation._id.toString());
};

export const chatService = {
  createMessage,
  getConversations,
  getMessages,
  getChatHistory,
};
