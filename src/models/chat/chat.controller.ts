
import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { catchAsync } from "../../shared/utils/catchAsync";
import sendResponse from "../../shared/utils/sendResponse";
import { chatService } from "./chat.service";

const createMessage = catchAsync(async (req: Request, res: Response) => {
  const senderId = req.user!.userId;
  const result = await chatService.createMessage(senderId, req.body);
  sendResponse(res, StatusCodes.CREATED, "Message sent", result);
});

const getConversations = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user!.userId;
  const result = await chatService.getConversations(userId);
  sendResponse(res, StatusCodes.OK, "Conversations retrieved", result);
});

const getMessages = catchAsync(async (req: Request, res: Response) => {
  const { conversationId } = req.params;
  const { page, limit } = req.query;
  const result = await chatService.getMessages(conversationId, Number(page || 1), Number(limit || 20));
  sendResponse(res, StatusCodes.OK, "Messages retrieved", result);
});

export const ChatController = {
  createMessage,
  getConversations,
  getMessages,
};
