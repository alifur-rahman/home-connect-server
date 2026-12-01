import express from "express";
import { USER_ROLES } from "../../shared/config/constants";
import { authMiddleware, requireRole } from "../../shared/middleware/auth.middleware";
import { validateRequest } from "../../shared/middleware/validateRequest";
import { ContentController } from "./content.controller";
import { ContentValidation } from "./content.validation";

const router = express.Router();


router.get("/:slug", ContentController.getContent);


router.post(
  "/",
  authMiddleware,
  requireRole([USER_ROLES.ADMIN, USER_ROLES.SUPPORT]),
  validateRequest(ContentValidation.createContent),
  ContentController.createContent
);

router.patch(
  "/:slug",
  authMiddleware,
  requireRole([USER_ROLES.ADMIN, USER_ROLES.SUPPORT]),
  validateRequest(ContentValidation.updateContent),
  ContentController.updateContent
);

export const ContentRoutes = router;
