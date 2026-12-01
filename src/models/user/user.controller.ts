

import { NextFunction, Request, Response } from "express";
import { AppError } from "../../shared/utils/AppError";
import { catchAsync } from "../../shared/utils/catchAsync";
import sendResponse from "../../shared/utils/sendResponse";
import { userService } from "./user.services";

export class UserController {
  
  getUserProfile = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const user = await userService.getUserById(req.params.id);

      if (!user) {
        return next(new AppError("User not found", 404));
      }

      sendResponse(res, 200, "User profile retrieved successfully", user);
    },
  );

  
  updateProfile = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const user = await userService.updateUser(req.params.id, req.body);

      if (!user) {
        return next(new AppError("User not found", 404));
      }

      sendResponse(res, 200, "Profile updated successfully", user);
    },
  );

  
  getUsers = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const result = await userService.getUsers(req.query);

      sendResponse(
        res,
        200,
        "Users retrieved successfully",
        result.users,
        result.pagination,
      );
    },
  );

  
  getCurrentUser = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const user = await userService.getUserById(req.user!.userId.toString());

      if (!user) {
        return next(new AppError("User not found", 404));
      }

      sendResponse(
        res,
        200,
        "Current user profile retrieved successfully",
        user,
      );
    },
  );

  
  updateCurrentUser = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const user = await userService.updateUser(
        req.user!.userId.toString(),
        req.body,
      );

      if (!user) {
        return next(new AppError("User not found", 404));
      }

      sendResponse(res, 200, "Profile updated successfully", user);
    },
  );

  
  toggleFavorite = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user!.userId.toString();
      const { propertyId } = req.params;

      const result = await userService.toggleFavoriteProperty(
        userId,
        propertyId,
      );

      sendResponse(res, 200, result.message, result);
    },
  );

  
  getFavorites = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user!.userId.toString();

      const favorites = await userService.getFavoriteProperties(userId);

      sendResponse(
        res,
        200,
        "Favorite properties retrieved successfully",
        favorites,
      );
    },
  );

  
  verifyPhone = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user!.userId.toString();
      const { idToken } = req.body;

      if (!idToken) {
        return next(new AppError("Firebase ID token is required", 400));
      }

      const user = await userService.verifyPhone(userId, idToken);

      sendResponse(res, 200, "Phone number verified successfully ✅", user);
    },
  );
}

export const userController = new UserController();
