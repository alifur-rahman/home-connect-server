
import { Router } from "express";
import { authMiddleware } from "../../shared/middleware/auth.middleware";
import { ContactController } from "./contact.controller";

const router = Router();


router.post("/", ContactController.createContact);


router.get("/", authMiddleware, ContactController.getAllContacts);
router.patch("/:id/status", authMiddleware, ContactController.updateContactStatus);
router.delete("/:id", authMiddleware, ContactController.deleteContact);

export const ContactRoutes = router;
