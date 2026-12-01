

import { Router } from "express";
import { authMiddleware } from "../../shared/middleware/auth.middleware";
import { checkRole } from "../../shared/middleware/checkRole.middleware";
import { subscriptionController } from "./subscription.controller";

const router = Router();






router.post(
  "/",
  authMiddleware,
  checkRole(["tenant"]),
  subscriptionController.createSubscription
);


router.get(
  "/:bookingId",
  authMiddleware,
  subscriptionController.getSubscriptionDetails
);


router.delete(
  "/:bookingId",
  authMiddleware,
  checkRole(["tenant"]),
  subscriptionController.cancelSubscription
);

export const subscriptionRoutes = router;

