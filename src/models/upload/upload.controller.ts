

import { NextFunction, Request, Response } from "express";
import { AppError } from "../../shared/utils/AppError";
import { catchAsync } from "../../shared/utils/catchAsync";
import sendResponse from "../../shared/utils/sendResponse";
import { uploadService } from "./upload.service";

export class UploadController {
  
  uploadImage = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      if (!req.file) {
        return next(new AppError("No file uploaded", 400));
      }

      const result = await uploadService.uploadImage(req.file, req.body.folder);

      sendResponse(res, 200, "Image uploaded successfully", result);
    },
  );

  
  uploadMultipleImages = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      if (!req.files || !Array.isArray(req.files) || req.files.length === 0) {
        return next(new AppError("No files uploaded", 400));
      }

      const results = await uploadService.uploadMultipleImages(
        req.files as Express.Multer.File[],
        req.body.folder,
      );

      sendResponse(res, 200, "Images uploaded successfully", results);
    },
  );

  
  deleteImage = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const { publicId } = req.body;

      if (!publicId) {
        return next(new AppError("Public ID is required", 400));
      }

      await uploadService.deleteImage(publicId);

      sendResponse(res, 200, "Image deleted successfully", null);
    },
  );
}

export const uploadController = new UploadController();
