

import { Router } from "express";
import { authMiddleware } from "../../shared/middleware/auth.middleware";
import { checkRole } from "../../shared/middleware/checkRole.middleware";
import { paymentMethodController } from "./paymentMethod.controller";

const router = Router();






router.get("/live", paymentMethodController.getLivePaymentMethods);






router.post(
  "/",
  authMiddleware,
  checkRole(["admin"]),
  paymentMethodController.createPaymentMethod
);


router.get(
  "/",
  authMiddleware,
  checkRole(["admin"]),
  paymentMethodController.getAllPaymentMethods
);


router.get(
  "/:id",
  authMiddleware,
  checkRole(["admin"]),
  paymentMethodController.getPaymentMethodById
);


router.patch(
  "/:id",
  authMiddleware,
  checkRole(["admin"]),
  paymentMethodController.updatePaymentMethod
);


router.delete(
  "/:id",
  authMiddleware,
  checkRole(["admin"]),
  paymentMethodController.deletePaymentMethod
);

export const paymentMethodRoutes = router;

