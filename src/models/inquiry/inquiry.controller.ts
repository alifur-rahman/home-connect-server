import { Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import { catchAsync } from '../../shared/utils/catchAsync';
import sendResponse from '../../shared/utils/sendResponse';
import { InquiryService } from './inquiry.service';

const createInquiry = catchAsync(async (req: Request, res: Response) => {

  const user = req.user!;

  if (user.role === 'landlord' || user.role === 'admin' || user.role === 'support') {


    const { AppError } = await import('../../shared/utils/AppError');
    throw new AppError('Only tenants can submit inquiries', 403);
  }

  const result = await InquiryService.createInquiry(user.userId, req.body);

  sendResponse(res, StatusCodes.CREATED, 'Inquiry sent successfully', result);
});

const getMyInquiries = catchAsync(async (req: Request, res: Response) => {
  const result = await InquiryService.getInquiriesForUser(req.user!.userId);
  sendResponse(res, StatusCodes.OK, 'Inquiries retrieved successfully', result);
});

const updateStatus = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { status } = req.body;
  const result = await InquiryService.updateInquiryStatus(id, req.user!.userId, status);
  sendResponse(res, StatusCodes.OK, 'Inquiry status updated successfully', result);
});

const replyToInquiry = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { message } = req.body;
  const result = await InquiryService.replyToInquiry(id, req.user!.userId, message);
  sendResponse(res, StatusCodes.OK, 'Reply sent successfully', result);
});

export const InquiryController = {
  createInquiry,
  getMyInquiries,
  updateStatus,
  replyToInquiry,
};
