

import { NextFunction, Request, Response } from "express";
import Stripe from "stripe";
import { AppError } from "../../shared/utils/AppError";
import { catchAsync } from "../../shared/utils/catchAsync";
import sendResponse from "../../shared/utils/sendResponse";
import { bookingService } from "../booking/booking.service";
import { escrowService } from "./escrow.service";
import { PaymentStatus, PaymentType } from "./payment.interface";
import { paymentService } from "./payment.service";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "", {
  apiVersion: "2023-10-16" as any,
});

class PaymentController {

  createRentPayment = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const tenantId = req.user?.userId;
      if (!tenantId) {
        return next(new AppError("Authentication required", 401));
      }

      const { bookingId, amount, rentMonth, method, notes } = req.body;

      const payment = await paymentService.createRentPayment(tenantId, {
        bookingId,
        amount,
        rentMonth: new Date(rentMonth),
        method,
        notes,
      });

      sendResponse(res, 201, "Rent payment created successfully", payment);
    },
  );


  createPaymentSession = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const tenantId = req.user?.userId;
      if (!tenantId) {
        return next(new AppError("Authentication required", 401));
      }

      const { id } = req.params;
      const { returnUrl } = req.body;

      if (!returnUrl) {
        return next(new AppError("Return URL is required", 400));
      }

      const result = await paymentService.createPaymentIntent(
        id,
        tenantId,
        returnUrl,
      );

      sendResponse(res, 200, "Payment session created successfully", result);
    },
  );

  createOfferPaymentSession = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;
      if (!userId) {
        return next(new AppError("Authentication required", 401));
      }

      const { id } = req.params;
      const { returnUrl } = req.body;

      if (!returnUrl) {
        return next(new AppError("Return URL is required", 400));
      }

      const result = await paymentService.createOfferPaymentSession(
        id,
        userId,
        returnUrl
      );

      sendResponse(res, 200, "Payment session created successfully", result);
    }
  );


  getPaymentHistory = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;
      const userRole = req.user?.role as "tenant" | "landlord";

      if (!userId) {
        return next(new AppError("Authentication required", 401));
      }

      const { type, status, startDate, endDate, page, limit } = req.query;

      const result = await paymentService.getPaymentHistory(userId, userRole, {
        type: type as PaymentType,
        status: status as PaymentStatus,
        startDate: startDate ? new Date(startDate as string) : undefined,
        endDate: endDate ? new Date(endDate as string) : undefined,
        page: parseInt(page as string) || 1,
        limit: Math.min(parseInt(limit as string) || 10, 50),
      });

      sendResponse(
        res,
        200,
        "Payment history retrieved successfully",
        result.payments,
        {
          page: parseInt(page as string) || 1,
          limit: Math.min(parseInt(limit as string) || 10, 50),
          total: result.pagination.total,
          totalPages: result.pagination.totalPages,
          hasNext:
            (parseInt(page as string) || 1) < result.pagination.totalPages,
          hasPrev: (parseInt(page as string) || 1) > 1,
        },
      );
    },
  );


  getUpcomingPayments = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const tenantId = req.user?.userId;
      if (!tenantId) {
        return next(new AppError("Authentication required", 401));
      }

      const days = Math.min(parseInt(req.query.days as string) || 30, 90);

      const payments = await paymentService.getUpcomingPayments(tenantId, days);

      sendResponse(
        res,
        200,
        "Upcoming payments retrieved successfully",
        payments,
      );
    },
  );


  getLandlordEarnings = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const landlordId = req.user?.userId;
      const userRole = req.user?.role;

      if (!landlordId) {
        return next(new AppError("Authentication required", 401));
      }

      if (userRole !== "landlord" && userRole !== "admin") {
        return next(new AppError("Only landlords can access earnings", 403));
      }

      const earnings = await paymentService.getLandlordEarnings(landlordId);

      sendResponse(res, 200, "Earnings retrieved successfully", earnings);
    },
  );


  getPaymentSummary = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;
      const userRole = req.user?.role as "tenant" | "landlord";

      if (!userId) {
        return next(new AppError("Authentication required", 401));
      }

      const summary = await paymentService.getPaymentSummary(userId, userRole);

      sendResponse(res, 200, "Payment summary retrieved successfully", summary);
    },
  );


  getMonthlySummary = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;
      const userRole = req.user?.role as "tenant" | "landlord";

      if (!userId) {
        return next(new AppError("Authentication required", 401));
      }

      const months = parseInt(req.query.months as string) || 12;
      const validMonths = Math.min(Math.max(months, 3), 24);

      const monthlyData = await paymentService.getMonthlySummary(
        userId,
        userRole,
        validMonths,
      );

      sendResponse(
        res,
        200,
        "Monthly payment summary retrieved successfully",
        monthlyData,
      );
    },
  );


  getPayment = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;
      if (!userId) {
        return next(new AppError("Authentication required", 401));
      }

      const { id } = req.params;
      const payment = await paymentService.getPaymentById(id, userId);

      sendResponse(res, 200, "Payment retrieved successfully", payment);
    },
  );


  cancelPayment = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;
      if (!userId) {
        return next(new AppError("Authentication required", 401));
      }

      const { id } = req.params;
      const { reason } = req.body;

      const payment = await paymentService.cancelPayment(id, userId, reason);

      sendResponse(res, 200, "Payment cancelled successfully", payment);
    },
  );


  handleWebhook = async (req: Request, res: Response) => {
    const sig = req.headers["stripe-signature"] as string;
    const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET!;

    let event: Stripe.Event;

    try {
      event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
    } catch (err) {
      console.log(`Webhook signature verification failed.`, err);
      return res.status(400).send(`Webhook Error: ${(err as Error).message}`);
    }

    try {
      switch (event.type) {
        case "checkout.session.completed":
          const session = event.data.object as Stripe.Checkout.Session;


          if (session.metadata?.type === "rent") {
            await paymentService.handlePaymentSuccess(session.id);
          } else {
            await bookingService.handlePaymentSuccess(session.id);
          }
          break;

        case "payment_intent.succeeded":
          console.log("Payment succeeded:", event.data.object.id);
          break;

        case "payment_intent.payment_failed":
          console.log("Payment failed:", event.data.object.id);
          break;

        default:
          console.log(`Unhandled event type: ${event.type}`);
      }


      res.json({ received: true });
    } catch (error) {
      console.error("Webhook handler error:", error);
      res.status(500).json({ error: "Webhook handler failed" });
    }
  };


  getConfig = catchAsync(async (req: Request, res: Response) => {
    sendResponse(res, 200, "Stripe configuration retrieved", {
      publishableKey: process.env.STRIPE_PUBLISHABLE_KEY,
    });
  });


  releaseHeldPayment = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const { id } = req.params;
      const payment = await escrowService.releaseFunds(id);

      sendResponse(res, 200, "Payment released to landlord ✅", payment);
    },
  );


  disputePayment = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;
      if (!userId) {
        return next(new AppError("Authentication required", 401));
      }

      const { id } = req.params;
      const { reason } = req.body;

      const payment = await escrowService.raiseDispute(
        id,
        userId,
        reason || "Admin dispute",
      );

      sendResponse(res, 200, "Payment marked as disputed ⚠️", payment);
    },
  );
}

export const paymentController = new PaymentController();
