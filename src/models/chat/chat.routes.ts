
import { Router } from "express";
import { authMiddleware } from "../../shared/middleware/auth.middleware";
import { ChatController } from "./chat.controller";

const router = Router();

router.use(authMiddleware);

router.post("/messages", ChatController.createMessage);
router.get("/conversations", ChatController.getConversations);
router.get("/messages/:conversationId", ChatController.getMessages);

export const chatRoutes = router;
