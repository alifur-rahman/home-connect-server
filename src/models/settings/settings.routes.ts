import { Router } from "express";
import { authMiddleware } from "../../shared/middleware/auth.middleware";
import { checkRole } from "../../shared/middleware/checkRole.middleware";
import { settingsController } from "./settings.controller";

const router = Router();

router.get(
  "/",
  authMiddleware,
  checkRole(["admin", "support"]), 
  settingsController.getSettings
);

router.patch(
  "/",
  authMiddleware,
  checkRole(["admin"]), 
  settingsController.updateSettings
);

export const settingsRoutes = router;
