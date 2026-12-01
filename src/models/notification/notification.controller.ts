

import { NextFunction, Request, Response } from "express";
import { validateRequest } from "../../shared/middleware/validateRequest";
import { AppError } from "../../shared/utils/AppError";
import { catchAsync } from "../../shared/utils/catchAsync";
import sendResponse from "../../shared/utils/sendResponse";
import { NotificationType } from "./notification.interface";
import { notificationService } from "./notification.service";
import {
  getNotificationsQuerySchema,
  notificationIdParamSchema,
} from "./notification.validation";

class NotificationController {
  
  create = catchAsync(async (req: Request, res: Response) => {
    const sender = req.user?.userId;
    const result = await notificationService.createNotification({
      ...req.body,
      sender, 
    });
    sendResponse(res, 201, "Notification created", result);
  });

  
  getNotifications = [
    validateRequest(getNotificationsQuerySchema, "query"),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;
      if (!userId) {
        return next(new AppError("Authentication required", 401));
      }

      const { page, limit, unreadOnly, type } = req.query;

      const result = await notificationService.getNotifications(userId, {
        page: page ? Number(page) : undefined,
        limit: limit ? Number(limit) : undefined,
        unreadOnly: unreadOnly === "true",
        type: type as NotificationType | undefined,
      });

      sendResponse(
        res,
        200,
        "Notifications retrieved successfully",
        result.notifications,
        {
          total: result.total,
          hasNext: result.hasMore,
        },
      );
    }),
  ];

  
  getUnreadCount = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;
      if (!userId) {
        return next(new AppError("Authentication required", 401));
      }

      const count = await notificationService.getUnreadCount(userId);

      sendResponse(res, 200, "Unread count retrieved", { count });
    },
  );

  
  getStats = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;
      if (!userId) {
        return next(new AppError("Authentication required", 401));
      }

      const stats = await notificationService.getNotificationStats(userId);

      sendResponse(res, 200, "Notification stats retrieved", stats);
    },
  );

  
  markAsRead = [
    validateRequest(notificationIdParamSchema, "params"),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;
      if (!userId) {
        return next(new AppError("Authentication required", 401));
      }

      const { notificationId } = req.params;

      await notificationService.markAsRead(notificationId, userId);

      sendResponse(res, 200, "Notification marked as read", null);
    }),
  ];

  
  markAllAsRead = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;
      if (!userId) {
        return next(new AppError("Authentication required", 401));
      }

      const count = await notificationService.markAllAsRead(userId);

      sendResponse(res, 200, `${count} notifications marked as read`, {
        count,
      });
    },
  );

  
  deleteNotification = [
    validateRequest(notificationIdParamSchema, "params"),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;
      if (!userId) {
        return next(new AppError("Authentication required", 401));
      }

      const { notificationId } = req.params;

      await notificationService.deleteNotification(notificationId, userId);

      sendResponse(res, 200, "Notification deleted successfully", null);
    }),
  ];

  
  clearAll = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;
      if (!userId) {
        return next(new AppError("Authentication required", 401));
      }

      const count = await notificationService.clearAllNotifications(userId);

      sendResponse(res, 200, `${count} notifications deleted`, { count });
    },
  );
}

export const notificationController = new NotificationController();
