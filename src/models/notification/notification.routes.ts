

import { Router } from "express";
import { authMiddleware } from "../../shared/middleware/auth.middleware";
import { notificationController } from "./notification.controller";

const router = Router();


router.use(authMiddleware);



router.post("/", notificationController.create);


router.get("/", notificationController.getNotifications);


router.get("/unread-count", notificationController.getUnreadCount);


router.get("/stats", notificationController.getStats);


router.patch("/read-all", notificationController.markAllAsRead);


router.patch("/:notificationId/read", notificationController.markAsRead);


router.delete("/:notificationId", notificationController.deleteNotification);


router.delete("/", notificationController.clearAll);

export const notificationRoutes = router;
