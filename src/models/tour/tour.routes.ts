import express from "express";
import { authMiddleware, requireRole } from "../../shared/middleware/auth.middleware";
import { tourController } from "./tour.controller";

const router = express.Router();

router.use(authMiddleware);

router.post("/", requireRole(["tenant"]), tourController.scheduleTour);
router.get("/my", tourController.getMyTours);
router.get("/incoming", tourController.getLandlordTours);
router.get("/property/:propertyId", tourController.getPropertyTours);
router.patch("/:id/status", tourController.updateTourStatus);
router.patch("/:id/cancel", tourController.tenantCancelTour);
router.patch("/:id", tourController.updateTour);
router.delete("/:id", tourController.deleteTour);

export const tourRoutes = router;
