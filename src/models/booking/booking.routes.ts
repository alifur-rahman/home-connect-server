

import { Router } from "express";
import { authMiddleware } from "../../shared/middleware/auth.middleware";
import { tenantOnly } from "../../shared/middleware/tenantOnly.middleware";
import { bookingController } from "./booking.controller";

const router = Router();


router.use(authMiddleware);


router.post("/", tenantOnly, bookingController.createBooking);


router.post("/payment", tenantOnly, bookingController.createPaymentSession);

router.post("/payment/verify", tenantOnly, bookingController.verifyPayment);


router.get("/my-bookings", bookingController.getUserBookings);


router.get("/:id", bookingController.getBooking);


router.post("/:id/cancel", bookingController.cancelBooking);


router.patch("/:id/approve", bookingController.approveBooking);


router.patch("/:id/reject", bookingController.rejectBooking);

export const bookingRoutes = router;
