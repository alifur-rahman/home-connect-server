

import express, { Router } from "express";
import { authMiddleware } from "../../shared/middleware/auth.middleware";
import { checkRole } from "../../shared/middleware/checkRole.middleware";
import { escrowController } from "./escrow.controller";
import { paymentController } from "./payment.controller";

const router = Router();






router.post(
  "/webhook",
  express.raw({ type: "application/json" }),
  paymentController.handleWebhook,
);


router.get("/config", paymentController.getConfig);






router.post("/rent", authMiddleware, paymentController.createRentPayment);


router.post(
  "/rent/:id/pay",
  authMiddleware,
  paymentController.createPaymentSession,
);

router.post(
  "/offer/:id/pay",
  authMiddleware,
  paymentController.createOfferPaymentSession
);


router.get("/history", authMiddleware, paymentController.getPaymentHistory);


router.get("/upcoming", authMiddleware, paymentController.getUpcomingPayments);


router.get(
  "/earnings",
  authMiddleware,
  checkRole(["landlord", "admin"]),
  paymentController.getLandlordEarnings,
);


router.get("/summary", authMiddleware, paymentController.getPaymentSummary);


router.get(
  "/monthly-summary",
  authMiddleware,
  paymentController.getMonthlySummary,
);


router.get("/:id", authMiddleware, paymentController.getPayment);


router.patch("/:id/cancel", authMiddleware, paymentController.cancelPayment);






router.get(
  "/escrow/held",
  authMiddleware,
  checkRole(["landlord", "admin"]),
  escrowController.getLandlordEscrowPayments,
);


router.get("/:id/escrow", authMiddleware, escrowController.getEscrowStatus);


router.post("/:id/dispute", authMiddleware, escrowController.raiseDispute);

export const paymentRoutes = router;
