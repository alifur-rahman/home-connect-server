

import express from "express";
import { upload } from "../../shared/config/multer.config";
import { authMiddleware } from "../../shared/middleware/auth.middleware";
import { handleMulterError } from "../../shared/middleware/multerErrorHandler";
import { validateRequest } from "../../shared/middleware/validateRequest";
import { authController } from "./auth.controller";
import { verifyEmailSchema } from "./auth.validation";

const router = express.Router();




router.post("/register", authController.register);


router.post("/login", authController.login);



router.post("/refresh-token", authController.refreshToken);


router.post("/sync-user", authController.syncUser);



router.post(
  "/verify-email",
  validateRequest(verifyEmailSchema),
  authController.verifyEmail,
);

router.post("/resend-verification", authController.resendVerification);


router.post("/forgot-password", authController.forgotPassword);


router.post("/reset-password", authController.resetPassword);


router.post("/change-password", authController.changePassword);


router.post("/logout", authController.logout);
router.use(authMiddleware);


router.get("/profile", authController.getProfile);


router.patch("/profile", authController.updateProfile);

router.post(
  "/profile/avatar",
  upload.single("avatar"),
  handleMulterError,
  authController.uploadAvatar,
);


router.get("/me", authController.getMe);

export const authRoutes = router;
