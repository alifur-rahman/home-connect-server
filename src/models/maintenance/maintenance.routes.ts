

import { Router } from "express";
import { authMiddleware } from "../../shared/middleware/auth.middleware";
import { checkRole } from "../../shared/middleware/checkRole.middleware";
import { maintenanceController } from "./maintenance.controller";

const router = Router();






router.post(
  "/request",
  authMiddleware,
  checkRole(["tenant"]),
  maintenanceController.createMaintenanceRequest
);


router.get("/", authMiddleware, maintenanceController.getMaintenanceRequests);


router.get(
  "/:id",
  authMiddleware,
  maintenanceController.getMaintenanceRequestById
);


router.patch(
  "/:id/update-status",
  authMiddleware,
  checkRole(["landlord", "admin", "support"]),
  maintenanceController.updateMaintenanceRequest
);

export const maintenanceRoutes = router;

