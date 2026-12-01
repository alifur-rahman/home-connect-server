
import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { catchAsync } from "../../shared/utils/catchAsync";
import sendResponse from "../../shared/utils/sendResponse";
import { ContactService } from "./contact.service";

const createContact = catchAsync(async (req: Request, res: Response) => {
  const result = await ContactService.createContact(req.body);
  sendResponse(res, StatusCodes.CREATED, "Contact message submitted successfully", result);
});

const getAllContacts = catchAsync(async (req: Request, res: Response) => {
  const result = await ContactService.getAllContacts(req.query);
  sendResponse(res, StatusCodes.OK, "Contacts retrieved successfully", result);
});

const updateContactStatus = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { status } = req.body;
  const result = await ContactService.updateContactStatus(id, status);
  sendResponse(res, StatusCodes.OK, "Contact status updated successfully", result);
});

const deleteContact = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  const result = await ContactService.deleteContact(id);
  sendResponse(res, StatusCodes.OK, "Contact deleted successfully", result);
});

export const ContactController = {
  createContact,
  getAllContacts,
  updateContactStatus,
  deleteContact,
};
