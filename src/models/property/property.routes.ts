

import express from "express";
import { upload } from "../../shared/config/multer.config";
import { authMiddleware, requireRole } from "../../shared/middleware/auth.middleware";
import { handleMulterError } from "../../shared/middleware/multerErrorHandler";
import { parseFormData } from "../../shared/middleware/parseFormData";
import { validateRequest } from "../../shared/middleware/validateRequest";
import { InquiryController } from "../inquiry/inquiry.controller";
import { tourController } from "../tour/tour.controller";
import { propertyController } from "./property.controller";
import { CreatePropertySchema } from "./property.validation";

const router = express.Router();




router.get("/", propertyController.getProperties);


router.get("/featured", propertyController.getFeaturedProperties);



router.get("/filters", propertyController.getAvailableFilters);


router.get("/city-stats", propertyController.getCityStats);


router.get("/city/:city", propertyController.getPropertiesByCity);


router.get("/compare", propertyController.compareProperties);


router.get("/:id", propertyController.getProperty);


router.use(authMiddleware);


router.post(
  "/",
  upload.fields([
    { name: "images", maxCount: 10 },
    { name: "documents", maxCount: 5 },
  ]),
  handleMulterError,
  parseFormData,
  validateRequest(CreatePropertySchema, "body"),
  requireRole(["landlord", "admin"]),
  propertyController.createProperty,
);


router.patch("/:id", propertyController.updateProperty);


router.delete("/:id", propertyController.deleteProperty);


router.post("/:id/favorite", propertyController.toggleFavorite);



router.post("/:id/inquiry", InquiryController.createInquiry);


router.post("/:id/tour", tourController.scheduleTour);




router.get("/user/my-properties", propertyController.getUserProperties);


router.get("/user/favorites", authMiddleware, propertyController.getUserFavoriteProperties);


router.patch("/:id/status", propertyController.updatePropertyStatus);

export const propertyRoutes = router;
