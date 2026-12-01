

import { NextFunction, Request, Response } from "express";
import { validateRequest } from "../../shared/middleware/validateRequest";
import { AppError } from "../../shared/utils/AppError";
import { catchAsync } from "../../shared/utils/catchAsync";
import sendResponse from "../../shared/utils/sendResponse";
import { bookingService } from "./booking.service";
import {
  bookingIdSchema,
  bookingPaymentSchema,
  cancelBookingSchema,
  createBookingSchema,
} from "./booking.validation";

export class BookingController {

  createBooking = [
    validateRequest(createBookingSchema),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const booking = await bookingService.createBooking(
        req.user!.userId,
        req.body,
      );

      sendResponse(res, 201, "Booking created successfully", booking);
    }),
  ];


  createPaymentSession = [
    validateRequest(bookingPaymentSchema),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const result = await bookingService.createPaymentSession(
        req.body.bookingId,
        req.body.returnUrl,
      );

      sendResponse(res, 200, "Payment session created successfully", result);
    }),
  ];


  getUserBookings = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const userType = (req.query.type as "tenant" | "landlord") || "tenant";
      const bookings = await bookingService.getUserBookings(
        req.user!.userId,
        userType,
      );

      sendResponse(res, 200, "Bookings retrieved successfully", bookings);
    },
  );


  cancelBooking = [
    validateRequest(bookingIdSchema, "params"),
    validateRequest(cancelBookingSchema, "body"),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const booking = await bookingService.cancelBooking(
        req.params.id,
        req.user!.userId,
        req.body.reason,
      );

      sendResponse(res, 200, "Booking cancelled successfully", booking);
    }),
  ];


  getBooking = [
    validateRequest(bookingIdSchema, "params"),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const bookings = await bookingService.getUserBookings(
        req.user!.userId,
        "tenant",
      );
      const booking = bookings.find(
        (b) => b?._id?.toString() === req.params.id,
      );

      if (!booking) {
        return next(new AppError("Booking not found", 404));
      }

      sendResponse(res, 200, "Booking retrieved successfully", booking);
    }),
  ];

  approveBooking = [
    validateRequest(bookingIdSchema, "params"),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const booking = await bookingService.approveBooking(
        req.params.id,
        req.user!.userId,
      );

      sendResponse(res, 200, "Booking approved successfully", booking);
    }),
  ];


  rejectBooking = [
    validateRequest(bookingIdSchema, "params"),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const { reason } = req.body;
      const booking = await bookingService.rejectBooking(
        req.params.id,
        req.user!.userId,
        reason || "Application rejected by landlord",
      );

      sendResponse(res, 200, "Booking rejected successfully", booking);
    }),
  ];

  verifyPayment = [
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const { session_id } = req.body;
      if (!session_id) {
        throw new AppError("Session ID is required", 400);
      }
      const booking = await bookingService.handlePaymentSuccess(session_id);
      sendResponse(res, 200, "Payment verified successfully", booking);
    }),
  ];
}

export const bookingController = new BookingController();
