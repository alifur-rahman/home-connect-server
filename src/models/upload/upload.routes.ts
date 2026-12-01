

import { Router } from "express";
import { upload } from "../../shared/config/multer.config";
import { authMiddleware } from "../../shared/middleware/auth.middleware";
import { handleMulterError } from "../../shared/middleware/multerErrorHandler";
import { uploadController } from "./upload.controller";

const router = Router();


router.use(authMiddleware);


router.post(
  "/image",
  upload.single("image"),
  handleMulterError,
  uploadController.uploadImage,
);


router.post(
  "/images",
  upload.array("images", 10),
  handleMulterError,
  uploadController.uploadMultipleImages,
);


router.delete("/image", uploadController.deleteImage);

export const uploadRoutes = router;
