import { Request, Response } from "express";
import httpStatus from "http-status";
import { catchAsync } from "../../shared/utils/catchAsync";
import sendResponse from "../../shared/utils/sendResponse";
import { ContentService } from "./content.service";

const createContent = catchAsync(async (req: any, res: Response) => {
  const userId = req.user?.userId || "admin";
  const payload = { ...req.body, createdBy: userId, updatedBy: userId };
  const result = await ContentService.createContent(payload);

  sendResponse(
    res,
    httpStatus.CREATED,
    "Content created successfully",
    result
  );
});

const getContent = catchAsync(async (req: Request, res: Response) => {
  const { slug } = req.params;
  const result = await ContentService.getContentBySlug(slug);

  if (!result) {
    return sendResponse(
      res,
      httpStatus.NOT_FOUND,
      "Content not found",
      null
    );
  }

  sendResponse(
    res,
    httpStatus.OK,
    "Content retrieved successfully",
    result
  );
});

const updateContent = catchAsync(async (req: any, res: Response) => {
  const { slug } = req.params;
  const userId = req.user?.userId || "admin";
  const result = await ContentService.updateContent(slug, req.body, userId);

  sendResponse(
    res,
    httpStatus.OK,
    "Content updated successfully",
    result
  );
});

export const ContentController = {
  createContent,
  getContent,
  updateContent,
};
