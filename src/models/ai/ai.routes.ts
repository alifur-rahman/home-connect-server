import { Router } from "express";
import { AIController } from "./ai.controller";

const router = Router();

// Route for AI-powered property comparison
// This could be restricted to logged-in users later
router.post(
  "/compare",
  AIController.generateComparisonInsight
);

export const AIRoutes = router;
