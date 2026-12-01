

import { Router } from "express";
import { authMiddleware } from "../../shared/middleware/auth.middleware";
import { checkRole } from "../../shared/middleware/checkRole.middleware";
import { financialController } from "./financial.controller";

const router = Router();






router.get(
  "/net-summary",
  authMiddleware,
  checkRole(["landlord", "admin", "support"]),
  financialController.getFinancialSummary
);

export const financialRoutes = router;

