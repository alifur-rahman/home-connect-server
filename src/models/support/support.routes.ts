

import { Router } from "express";
import { authMiddleware } from "../../shared/middleware/auth.middleware";
import { supportController } from "./support.controller";

const router = Router();



router.use(authMiddleware);




router.get("/tickets", supportController.getTickets);


router.get("/tickets/:ticketId", supportController.getTicketById);


router.post("/tickets", supportController.createTicket);


router.patch("/tickets/:ticketId", supportController.updateTicket);




router.get("/knowledge-base", supportController.getKnowledgeBaseArticles);


router.get(
  "/knowledge-base/:articleId",
  supportController.getKnowledgeBaseArticleById,
);


router.post("/knowledge-base", supportController.createKnowledgeBaseArticle);


router.put(
  "/knowledge-base/:articleId",
  supportController.updateKnowledgeBaseArticle,
);


router.delete(
  "/knowledge-base/:articleId",
  supportController.deleteKnowledgeBaseArticle,
);




router.get("/faqs", supportController.getFAQs);


router.get("/faqs/:faqId", supportController.getFAQById);


router.post("/faqs", supportController.createFAQ);


router.put("/faqs/:faqId", supportController.updateFAQ);


router.delete("/faqs/:faqId", supportController.deleteFAQ);




router.get("/guides", supportController.getUserGuides);


router.get("/guides/:guideId", supportController.getUserGuideById);


router.post("/guides", supportController.createUserGuide);


router.put("/guides/:guideId", supportController.updateUserGuide);


router.delete("/guides/:guideId", supportController.deleteUserGuide);

export const supportRoutes = router;

