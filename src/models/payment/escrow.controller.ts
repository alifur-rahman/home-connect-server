

import { NextFunction, Request, Response } from "express";
import { AppError } from "../../shared/utils/AppError";
import { catchAsync } from "../../shared/utils/catchAsync";
import sendResponse from "../../shared/utils/sendResponse";
import { escrowService } from "./escrow.service";

class EscrowController {
  
  getEscrowStatus = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const { id: paymentId } = req.params;

      const status = await escrowService.getEscrowStatus(paymentId);

      sendResponse(res, 200, "Escrow status retrieved successfully", status);
    },
  );

  
  raiseDispute = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;
      if (!userId) {
        return next(new AppError("Authentication required", 401));
      }

      const { id: paymentId } = req.params;
      const { reason } = req.body;

      if (!reason || reason.trim().length === 0) {
        return next(new AppError("Dispute reason is required", 400));
      }

      const payment = await escrowService.raiseDispute(
        paymentId,
        userId,
        reason,
      );

      sendResponse(
        res,
        200,
        "Dispute raised successfully. Funds are now frozen pending resolution.",
        payment,
      );
    },
  );

  
  resolveDispute = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const adminId = req.user?.userId;
      if (!adminId) {
        return next(new AppError("Authentication required", 401));
      }

      const { id: paymentId } = req.params;
      const { resolution } = req.body;

      if (!resolution || !["release", "refund"].includes(resolution)) {
        return next(
          new AppError(
            "Resolution must be either 'release' (to landlord) or 'refund' (to tenant)",
            400,
          ),
        );
      }

      const payment = await escrowService.resolveDispute(
        paymentId,
        resolution,
        adminId,
      );

      const message =
        resolution === "release"
          ? "Dispute resolved: Funds released to landlord"
          : "Dispute resolved: Funds refunded to tenant";

      sendResponse(res, 200, message, payment);
    },
  );

  
  getLandlordEscrowPayments = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const landlordId = req.user?.userId;
      const userRole = req.user?.role;

      if (!landlordId) {
        return next(new AppError("Authentication required", 401));
      }

      if (userRole !== "landlord" && userRole !== "admin") {
        return next(
          new AppError("Only landlords can view their escrow payments", 403),
        );
      }

      const payments =
        await escrowService.getLandlordEscrowPayments(landlordId);

      sendResponse(
        res,
        200,
        "Escrow payments retrieved successfully",
        payments,
      );
    },
  );

  
  getDisputedPayments = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const payments = await escrowService.getDisputedPayments();

      sendResponse(
        res,
        200,
        "Disputed payments retrieved successfully",
        payments,
      );
    },
  );

  
  getEscrowStats = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const stats = await escrowService.getEscrowStats();

      sendResponse(res, 200, "Escrow statistics retrieved successfully", stats);
    },
  );

  
  manualRelease = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const { id: paymentId } = req.params;

      const payment = await escrowService.releaseFunds(paymentId);

      sendResponse(res, 200, "Funds released successfully", payment);
    },
  );

  
  refundPayment = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const { id: paymentId } = req.params;
      const { reason } = req.body;

      const payment = await escrowService.refundPayment(paymentId, reason);

      sendResponse(res, 200, "Payment refunded successfully", payment);
    },
  );
}

export const escrowController = new EscrowController();
