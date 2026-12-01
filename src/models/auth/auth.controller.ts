

import { NextFunction, Request, Response } from "express";
import {
  ACCESS_TOKEN_COOKIE_NAME,
  ACCESS_TOKEN_COOKIE_OPTIONS,
  CLEAR_COOKIE_OPTIONS,
  REFRESH_TOKEN_COOKIE_NAME,
  REFRESH_TOKEN_COOKIE_OPTIONS,
} from "../../shared/config/cookie.config";
import { validateRequest } from "../../shared/middleware/validateRequest";
import { AppError } from "../../shared/utils/AppError";
import { catchAsync } from "../../shared/utils/catchAsync";
import sendResponse from "../../shared/utils/sendResponse";
import { uploadService } from "../upload/upload.service";
import { registerUserSchema } from "../user/user.validation";
import { authService } from "./auth.services";
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  syncUserSchema,
  updateProfileSchema,
  verifyEmailSchema
} from "./auth.validation";

export class AuthController {

  register = [
    validateRequest(registerUserSchema, "body"),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const result = await authService.register(req.body);


      res.cookie(
        REFRESH_TOKEN_COOKIE_NAME,
        result.refreshToken,
        REFRESH_TOKEN_COOKIE_OPTIONS,
      );

      res.cookie(
        ACCESS_TOKEN_COOKIE_NAME,
        result.token,
        ACCESS_TOKEN_COOKIE_OPTIONS,
      );


      const { refreshToken, ...safeResult } = result;

      sendResponse(
        res,
        201,
        "User registered successfully. Please check your email for verification.",
        safeResult,
      );
    }),
  ];

  syncUser = [
    validateRequest(syncUserSchema, "body"),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      // Expect Authorization: Bearer <token>
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return next(new AppError("Missing Firebase ID Token", 401));
      }
      const idToken = authHeader.split(" ")[1];

      const result = await authService.syncUser(req.body, idToken);

      res.cookie(
        REFRESH_TOKEN_COOKIE_NAME,
        result.refreshToken,
        REFRESH_TOKEN_COOKIE_OPTIONS,
      );

      res.cookie(
        ACCESS_TOKEN_COOKIE_NAME,
        result.token,
        ACCESS_TOKEN_COOKIE_OPTIONS,
      );

      const { refreshToken, ...safeResult } = result;

      sendResponse(res, 200, "User synced successfully", safeResult);
    }),
  ];


  login = [
    validateRequest(loginSchema, "body"),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const result = await authService.login(req.body);


      res.cookie(
        REFRESH_TOKEN_COOKIE_NAME,
        result.refreshToken,
        REFRESH_TOKEN_COOKIE_OPTIONS,
      );

      res.cookie(
        ACCESS_TOKEN_COOKIE_NAME,
        result.token,
        ACCESS_TOKEN_COOKIE_OPTIONS,
      );


      const { refreshToken, ...safeResult } = result;

      sendResponse(res, 200, "Login successful", safeResult);
    }),
  ];


  refreshToken = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {

      const refreshToken =
        req.cookies?.[REFRESH_TOKEN_COOKIE_NAME] || req.body.refreshToken;

      if (!refreshToken) {
        return next(new AppError("Refresh token is required", 400));
      }

      const result = await authService.refreshToken(refreshToken);


      res.cookie(
        REFRESH_TOKEN_COOKIE_NAME,
        result.refreshToken,
        REFRESH_TOKEN_COOKIE_OPTIONS,
      );

      res.cookie(
        ACCESS_TOKEN_COOKIE_NAME,
        result.token,
        ACCESS_TOKEN_COOKIE_OPTIONS,
      );


      const { refreshToken: newRefreshToken, ...safeResult } = result;

      sendResponse(res, 200, "Token refreshed successfully", safeResult);
    },
  );


  forgotPassword = [
    validateRequest(forgotPasswordSchema),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const result = await authService.forgotPassword(req.body);
      sendResponse(res, 200, "Password reset email sent successfully", result);
    }),
  ];


  resetPassword = [
    validateRequest(resetPasswordSchema),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const result = await authService.resetPassword(req.body);
      sendResponse(res, 200, "Password reset successfully", result);
    }),
  ];


  changePassword = [
    validateRequest(changePasswordSchema),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;
      if (!userId) {
        return next(new AppError("User not authenticated", 401));
      }
      const result = await authService.changePassword(userId, req.body);
      sendResponse(res, 200, "Password changed successfully", result);
    }),
  ];


  verifyEmail = [
    validateRequest(verifyEmailSchema),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const result = await authService.verifyEmail(req.body);

      res.cookie(
        REFRESH_TOKEN_COOKIE_NAME,
        result.refreshToken,
        REFRESH_TOKEN_COOKIE_OPTIONS,
      );

      res.cookie(
        ACCESS_TOKEN_COOKIE_NAME,
        result.token,
        ACCESS_TOKEN_COOKIE_OPTIONS,
      );

      const { refreshToken, ...safeResult } = result;

      sendResponse(res, 200, "Email verified successfully ✅", safeResult);
    }),
  ];


  resendVerification = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const email = req.body.email;
      if (!email) {
        throw new AppError("Email is required", 400);
      }
      const result = await authService.resendVerificationEmail(email);
      sendResponse(res, 200, result.message, null);
    },
  );

  getProfile = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      sendResponse(res, 200, "Profile retrieved successfully", req.user);
    },
  );


  updateProfile = [
    validateRequest(updateProfileSchema),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;
      if (!userId) {
        return next(new AppError("User not authenticated", 401));
      }
      const user = await authService.updateProfile(userId, req.body);
      sendResponse(res, 200, "Profile updated successfully", user);
    }),
  ];

  uploadAvatar = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
    const userId = req.user?.userId;
    if (!userId) {
      return next(new AppError("User not authenticated", 401));
    }

    if (!req.file) {
      return next(new AppError("No file uploaded", 400));
    }

    // Upload to cloudinary
    const result = await uploadService.uploadImage(req.file, "avatars");

    // Update user profile with new avatar URL
    const user = await authService.updateProfile(userId, { avatar: result.url });

    sendResponse(res, 200, "Avatar uploaded successfully ✅", user);
  });


  logout = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;

      if (userId) {
        try {
          await authService.logout(userId);
        } catch (error) {
          console.error("Backend service logout failed:", error);
        }
      }

      res.clearCookie(REFRESH_TOKEN_COOKIE_NAME, CLEAR_COOKIE_OPTIONS);
      res.clearCookie(ACCESS_TOKEN_COOKIE_NAME, CLEAR_COOKIE_OPTIONS);

      sendResponse(res, 200, "Logout successful", null);
    },
  );


  getMe = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;
      if (!userId) {
        return next(new AppError("User not authenticated", 401));
      }
      sendResponse(res, 200, "Profile retrieved successfully", req.user);
    },
  );
}

export const authController = new AuthController();
