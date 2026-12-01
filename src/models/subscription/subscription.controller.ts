

import { NextFunction, Request, Response } from "express";
import { AppError } from "../../shared/utils/AppError";
import { validateRequest } from "../../shared/middleware/validateRequest";
import { catchAsync } from "../../shared/utils/catchAsync";
import sendResponse from "../../shared/utils/sendResponse";
import { subscriptionService } from "./subscription.service";
import {
  CreateSubscriptionSchema,
  SubscriptionIdSchema,
} from "./subscription.validation";

class SubscriptionController {
  
  createSubscription = [
    validateRequest(CreateSubscriptionSchema),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;

      if (!userId) {
        return next(new AppError("Authentication required", 401));
      }

      const result = await subscriptionService.createRecurringSubscription(
        req.body.bookingId,
        userId
      );

      sendResponse(
        res,
        201,
        "Recurring subscription created successfully",
        result
      );
    }),
  ];

  
  cancelSubscription = [
    validateRequest(SubscriptionIdSchema, "params"),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;

      if (!userId) {
        return next(new AppError("Authentication required", 401));
      }

      const { bookingId } = req.params;
      const result = await subscriptionService.cancelSubscription(
        bookingId,
        userId
      );

      sendResponse(res, 200, result.message, null);
    }),
  ];

  
  getSubscriptionDetails = [
    validateRequest(SubscriptionIdSchema, "params"),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;

      if (!userId) {
        return next(new AppError("Authentication required", 401));
      }

      const { bookingId } = req.params;
      const subscription = await subscriptionService.getSubscriptionDetails(
        bookingId,
        userId
      );

      sendResponse(
        res,
        200,
        "Subscription details retrieved successfully",
        subscription
      );
    }),
  ];
}

export const subscriptionController = new SubscriptionController();

