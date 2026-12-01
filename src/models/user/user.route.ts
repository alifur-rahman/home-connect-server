

import { Router } from "express";
import { authMiddleware, requireRole } from "../../shared/middleware/auth.middleware";
import { validate } from "../../shared/middleware/validationMiddleware";
import { userController } from "./user.controller";
import { userUpdateSchema } from "./user.validation";

const router = Router();


router.use(authMiddleware);


router.get("/", userController.getUsers);


router.get("/:id", userController.getUserProfile);


router.put("/:id", validate(userUpdateSchema), userController.updateProfile);


router.post("/favorites/:propertyId", requireRole(["tenant"]), userController.toggleFavorite);


router.get("/favorites", userController.getFavorites);


router.post("/verify-phone", userController.verifyPhone);

export const userRoutes = router;
