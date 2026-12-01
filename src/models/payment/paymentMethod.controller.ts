

import { NextFunction, Request, Response } from "express";
import { AppError } from "../../shared/utils/AppError";
import { validateRequest } from "../../shared/middleware/validateRequest";
import { catchAsync } from "../../shared/utils/catchAsync";
import sendResponse from "../../shared/utils/sendResponse";
import { paymentMethodService } from "./paymentMethod.service";
import {
  CreatePaymentMethodSchema,
  UpdatePaymentMethodSchema,
  PaymentMethodIdSchema,
  CreatePaymentMethodInput,
  UpdatePaymentMethodInput,
} from "./paymentMethod.validation";

class PaymentMethodController {
  
  createPaymentMethod = [
    validateRequest(CreatePaymentMethodSchema),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const method = await paymentMethodService.createPaymentMethod(
        req.body as CreatePaymentMethodInput["body"]
      );

      sendResponse(res, 201, "Payment method created successfully", method);
    }),
  ];

  
  getAllPaymentMethods = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const methods = await paymentMethodService.getAllPaymentMethods();

      sendResponse(
        res,
        200,
        "Payment methods retrieved successfully",
        methods
      );
    }
  );

  
  getLivePaymentMethods = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const methods = await paymentMethodService.getLivePaymentMethods();

      sendResponse(
        res,
        200,
        "Live payment methods retrieved successfully",
        methods
      );
    }
  );

  
  getPaymentMethodById = [
    validateRequest(PaymentMethodIdSchema, "params"),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const { id } = req.params;
      const method = await paymentMethodService.getPaymentMethodById(id);

      sendResponse(
        res,
        200,
        "Payment method retrieved successfully",
        method
      );
    }),
  ];

  
  updatePaymentMethod = [
    validateRequest(PaymentMethodIdSchema, "params"),
    validateRequest(UpdatePaymentMethodSchema),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const { id } = req.params;
      const updated = await paymentMethodService.updatePaymentMethod(
        id,
        req.body as UpdatePaymentMethodInput["body"]
      );

      sendResponse(
        res,
        200,
        "Payment method updated successfully",
        updated
      );
    }),
  ];

  
  deletePaymentMethod = [
    validateRequest(PaymentMethodIdSchema, "params"),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const { id } = req.params;
      await paymentMethodService.deletePaymentMethod(id);

      sendResponse(res, 200, "Payment method deleted successfully", null);
    }),
  ];
}

export const paymentMethodController = new PaymentMethodController();

