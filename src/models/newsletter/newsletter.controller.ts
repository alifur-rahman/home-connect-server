
import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { catchAsync } from "../../shared/utils/catchAsync";
import sendResponse from "../../shared/utils/sendResponse";
import { NewsletterService } from "./newsletter.service";

const subscribe = catchAsync(async (req: Request, res: Response) => {
  const { email } = req.body;
  const result = await NewsletterService.subscribe(email);
  sendResponse(res, StatusCodes.CREATED, "Subscribed successfully", result);
});

const getAllSubscribers = catchAsync(async (req: Request, res: Response) => {
  const result = await NewsletterService.getAllSubscribers(req.query);
  sendResponse(res, StatusCodes.OK, "Subscribers retrieved", result);
});

const updateSubscriberStatus = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { status } = req.body;
  const result = await NewsletterService.updateSubscriberStatus(id, status);
  sendResponse(res, StatusCodes.OK, "Subscriber status updated", result);
});

const deleteSubscriber = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  const result = await NewsletterService.deleteSubscriber(id);
  sendResponse(res, StatusCodes.OK, "Subscriber deleted", result);
});

const sendBulkEmail = catchAsync(async (req: Request, res: Response) => {
  const user = req.user!;
  const result = await NewsletterService.sendBulkEmail(user.userId, req.body);
  sendResponse(res, StatusCodes.OK, "Email sending process started", result);
});

const unsubscribeByToken = catchAsync(async (req: Request, res: Response) => {
  const { token } = req.params;
  const result = await NewsletterService.unsubscribeByToken(token);
  sendResponse(res, StatusCodes.OK, "Unsubscribed successfully", result);
});

const getMailLogs = catchAsync(async (req: Request, res: Response) => {
  const result = await NewsletterService.getMailLogs(req.query);
  sendResponse(res, StatusCodes.OK, "Mail logs retrieved", result);
});

export const NewsletterController = {
  subscribe,
  getAllSubscribers,
  updateSubscriberStatus,
  deleteSubscriber,
  sendBulkEmail,
  unsubscribeByToken,
  getMailLogs,
};
