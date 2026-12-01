
import { NextFunction, Request, Response } from "express";
import { validateRequest } from "../../shared/middleware/validateRequest";
import { catchAsync } from "../../shared/utils/catchAsync";
import sendResponse from "../../shared/utils/sendResponse";
import { orderHomeService } from "./order-home.service";
import {
  createOrderHomeSchema,
  orderIdSchema,
  acceptOrderSchema,
  respondToOrderSchema,
  completeOrderSchema,
  requestRefundSchema,
  processRefundSchema,
  updatePaymentStatusSchema,
} from "./order-home.validation";

export class OrderHomeController {
  
  getPackages = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const packages = orderHomeService.getAvailablePackages();
      sendResponse(res, 200, "Packages retrieved successfully", { packages });
    }
  );

  
  createOrder = [
    validateRequest(createOrderHomeSchema),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const order = await orderHomeService.createOrder(
        req.user!.userId,
        req.body
      );

      sendResponse(res, 201, "Order created successfully", { order });
    }),
  ];

  
  getMyOrders = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const orders = await orderHomeService.getUserOrders(req.user!.userId);
      sendResponse(res, 200, "Orders retrieved successfully", { orders });
    }
  );

  
  getAllOrders = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const filters = {
        status: req.query.status as string | undefined,
        assignedTo: req.query.assignedTo as string | undefined,
        listingType: req.query.listingType as string | undefined,
      };

      const orders = await orderHomeService.getAllOrders(filters);
      sendResponse(res, 200, "Orders retrieved successfully", { orders });
    }
  );

  
  getOrderById = [
    validateRequest(orderIdSchema),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const order = await orderHomeService.getOrderById(
        req.params.id,
        req.user!.userId
      );
      sendResponse(res, 200, "Order retrieved successfully", { order });
    }),
  ];

  
  acceptOrder = [
    validateRequest(acceptOrderSchema),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const order = await orderHomeService.acceptOrder(
        req.params.id,
        req.body.assignedTo
      );
      sendResponse(res, 200, "Order accepted successfully", { order });
    }),
  ];

  
  respondToOrder = [
    validateRequest(respondToOrderSchema),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const order = await orderHomeService.respondToOrder(
        req.params.id,
        req.user!.userId,
        req.body
      );
      sendResponse(res, 200, "Response added successfully", { order });
    }),
  ];

  
  completeOrder = [
    validateRequest(completeOrderSchema),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const order = await orderHomeService.completeOrder(
        req.params.id,
        req.user!.userId
      );
      sendResponse(res, 200, "Order completed successfully", { order });
    }),
  ];

  
  checkRefundEligibility = [
    validateRequest(orderIdSchema),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const eligibility = await orderHomeService.checkRefundEligibility(
        req.params.id
      );
      sendResponse(res, 200, "Refund eligibility checked", eligibility);
    }),
  ];

  
  requestRefund = [
    validateRequest(requestRefundSchema),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const order = await orderHomeService.requestRefund(
        req.params.id,
        req.user!.userId,
        req.body.reason
      );
      sendResponse(res, 200, "Refund requested successfully", { order });
    }),
  ];

  
  processRefund = [
    validateRequest(processRefundSchema),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const order = await orderHomeService.processRefund(
        req.params.id,
        req.user!.userId
      );
      sendResponse(res, 200, "Refund processed successfully", { order });
    }),
  ];

  
  updatePaymentStatus = [
    validateRequest(updatePaymentStatusSchema),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const order = await orderHomeService.updatePaymentStatus(
        req.params.id,
        req.body.paymentStatus,
        req.body.paymentIntentId,
        req.body.transactionId
      );
      sendResponse(res, 200, "Payment status updated", { order });
    }),
  ];
}

export const orderHomeController = new OrderHomeController();

