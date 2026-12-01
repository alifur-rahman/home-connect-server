

import { Router } from "express";
import { authMiddleware } from "../../shared/middleware/auth.middleware";
import { checkRole } from "../../shared/middleware/checkRole.middleware";
import { validateRequest } from "../../shared/middleware/validateRequest";
import { pollController } from "./poll.controller";
import {
  createPollSchema,
  updatePollSchema,
  voteSchema,
} from "./poll.validation";

const router = Router();



router.use(authMiddleware);


router.post(
  "/",
  checkRole(["landlord", "admin", "support"]),
  validateRequest(createPollSchema, "body"),
  pollController.createPoll,
);


router.get("/", pollController.getPolls);


router.get("/:id", pollController.getPollById);


router.patch(
  "/:id",
  validateRequest(updatePollSchema, "body"),
  pollController.updatePoll,
);


router.delete("/:id", pollController.deletePoll);


router.post(
  "/:id/vote",
  validateRequest(voteSchema, "body"),
  pollController.voteOnPoll,
);


router.post("/:id/close", pollController.closePoll);

export const pollRoutes = router;

