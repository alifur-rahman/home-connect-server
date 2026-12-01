
import { Router } from "express";
import { authMiddleware } from "../../shared/middleware/auth.middleware";
import { rateLimiters } from "../../shared/middleware/rateLimiter.middleware";
import { NewsletterController } from "./newsletter.controller";

const router = Router();


router.post("/subscribe", rateLimiters.api, NewsletterController.subscribe);
router.get("/unsubscribe/:token", NewsletterController.unsubscribeByToken);


router.get("/", authMiddleware, NewsletterController.getAllSubscribers);
router.get("/logs", authMiddleware, NewsletterController.getMailLogs);
router.patch("/:id/status", authMiddleware, NewsletterController.updateSubscriberStatus);
router.delete("/:id", authMiddleware, NewsletterController.deleteSubscriber);
router.post("/send", authMiddleware, NewsletterController.sendBulkEmail);

export const newsletterRoutes = router;
