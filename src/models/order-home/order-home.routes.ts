
import { Router } from "express";
import { authMiddleware } from "../../shared/middleware/auth.middleware";
import { adminOnly } from "../../shared/middleware/adminOnly.middleware";
import { orderHomeController } from "./order-home.controller";

const router = Router();


router.use(authMiddleware);


router.get("/packages", orderHomeController.getPackages);


router.post("/", orderHomeController.createOrder);


router.get("/my-orders", orderHomeController.getMyOrders);


router.get("/", orderHomeController.getAllOrders);


router.get("/:id", orderHomeController.getOrderById);


router.patch("/:id/accept", orderHomeController.acceptOrder);


router.patch("/:id/respond", orderHomeController.respondToOrder);


router.patch("/:id/complete", orderHomeController.completeOrder);


router.get("/:id/refund-eligibility", orderHomeController.checkRefundEligibility);


router.post("/:id/request-refund", orderHomeController.requestRefund);


router.post("/:id/process-refund", adminOnly, orderHomeController.processRefund);


router.patch("/:id/payment-status", orderHomeController.updatePaymentStatus);

export const orderHomeRoutes = router;

