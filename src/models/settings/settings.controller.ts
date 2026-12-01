import { Request, Response } from "express";
import httpStatus from "http-status";
import { catchAsync } from "../../shared/utils/catchAsync";
import sendResponse from "../../shared/utils/sendResponse";
import { settingsService } from "./settings.service";

const getSettings = catchAsync(async (req: Request, res: Response) => {
  const result = await settingsService.getSettings();
  sendResponse(res, httpStatus.OK, "Site settings retrieved successfully", result);
});

const updateSettings = catchAsync(async (req: Request, res: Response) => {
  const result = await settingsService.updateSettings(req.body);
  sendResponse(res, httpStatus.OK, "Site settings updated successfully", result);
});

export const settingsController = {
  getSettings,
  updateSettings,
};
