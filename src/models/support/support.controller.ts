

import { NextFunction, Request, Response } from "express";
import { validateRequest } from "../../shared/middleware/validateRequest";
import { AppError } from "../../shared/utils/AppError";
import { catchAsync } from "../../shared/utils/catchAsync";
import sendResponse from "../../shared/utils/sendResponse";
import { supportService } from "./support.service";
import {
  createFAQSchema,
  createKnowledgeBaseArticleSchema,
  createTicketSchema,
  createUserGuideSchema,
  faqIdParamSchema,
  getFAQsQuerySchema,
  getKnowledgeBaseArticlesQuerySchema,
  getTicketsQuerySchema,
  getUserGuidesQuerySchema,
  knowledgeBaseIdParamSchema,
  ticketIdParamSchema,
  updateFAQSchema,
  updateKnowledgeBaseArticleSchema,
  updateTicketSchema,
  updateUserGuideSchema,
  userGuideIdParamSchema
} from "./support.validation";

class SupportController {
  

  
  getTickets = [
    validateRequest(getTicketsQuerySchema, "query"),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;
      if (!userId) {
        return next(new AppError("Authentication required", 401));
      }

      const { page, limit, status, priority, search, userId: filterUserId, assignedTo } = req.query;

      
      const userRole = req.user?.role;
      let effectiveUserId = filterUserId as string | undefined;

      if (userRole !== "admin" && userRole !== "support") {
        effectiveUserId = userId; 
      }

      const result = await supportService.getTickets({
        page: page ? Number(page) : undefined,
        limit: limit ? Number(limit) : undefined,
        status: status as string | undefined,
        priority: priority as string | undefined,
        search: search as string | undefined,
        userId: effectiveUserId,
        assignedTo: assignedTo as string | undefined,
      });

      sendResponse(res, 200, "Tickets retrieved successfully", result.tickets, {
        total: result.total,
        hasNext: result.hasMore,
      });
    }),
  ];

  
  getTicketById = [
    validateRequest(ticketIdParamSchema, "params"),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;
      if (!userId) {
        return next(new AppError("Authentication required", 401));
      }

      const { ticketId } = req.params;
      const ticket = await supportService.getTicketById(ticketId);

      
      const userRole = req.user?.role;
      if (
        userRole !== "admin" &&
        userRole !== "support" &&
        ticket.user?._id.toString() !== userId &&
        ticket.user?.toString() !== userId
      ) {
        return next(new AppError("You do not have permission to view this ticket", 403));
      }

      sendResponse(res, 200, "Ticket retrieved successfully", ticket);
    }),
  ];

  
  createTicket = [
    validateRequest(createTicketSchema, "body"),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;
      if (!userId) {
        return next(new AppError("Authentication required", 401));
      }

      const ticket = await supportService.createTicket(req.body, userId);
      sendResponse(res, 201, "Ticket created successfully", ticket);
    }),
  ];

  
  updateTicket = [
    validateRequest(ticketIdParamSchema, "params"),
    validateRequest(updateTicketSchema, "body"),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;
      if (!userId) {
        return next(new AppError("Authentication required", 401));
      }

      
      
      
      

      const userRole = req.user?.role;
      const { ticketId } = req.params;

      
      if (userRole !== "admin" && userRole !== "support") {
        
        if (Object.keys(req.body).length === 1 && req.body.status === 'closed') {
          const ticket = await supportService.getTicketById(ticketId);
          if (ticket.user?._id.toString() !== userId && ticket.user?.toString() !== userId) {
            return next(new AppError("Unauthorized", 403));
          }
          
        } else {
          return next(new AppError("Only support staff can update tickets", 403));
        }
      }

      const ticket = await supportService.updateTicket(ticketId, req.body, userId);
      sendResponse(res, 200, "Ticket updated successfully", ticket);
    }),
  ];

  

  
  getKnowledgeBaseArticles = [
    validateRequest(getKnowledgeBaseArticlesQuerySchema, "query"),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;
      if (!userId) {
        return next(new AppError("Authentication required", 401));
      }

      const { page, limit, category, search, isPublished } = req.query;

      const result = await supportService.getKnowledgeBaseArticles({
        page: page ? Number(page) : undefined,
        limit: limit ? Number(limit) : undefined,
        category: category as string | undefined,
        search: search as string | undefined,
        isPublished:
          isPublished === "true"
            ? true
            : isPublished === "false"
              ? false
              : undefined,
      });

      sendResponse(
        res,
        200,
        "Articles retrieved successfully",
        result.articles,
        {
          total: result.total,
          hasNext: result.hasMore,
        },
      );
    }),
  ];

  
  getKnowledgeBaseArticleById = [
    validateRequest(knowledgeBaseIdParamSchema, "params"),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;
      if (!userId) {
        return next(new AppError("Authentication required", 401));
      }

      const { articleId } = req.params;
      const article = await supportService.getKnowledgeBaseArticleById(articleId);

      sendResponse(res, 200, "Article retrieved successfully", article);
    }),
  ];

  
  createKnowledgeBaseArticle = [
    validateRequest(createKnowledgeBaseArticleSchema, "body"),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;
      if (!userId) {
        return next(new AppError("Authentication required", 401));
      }

      
      const userRole = req.user?.role;
      if (userRole !== "admin" && userRole !== "support") {
        return next(
          new AppError("Only admins and support staff can create articles", 403),
        );
      }

      const article = await supportService.createKnowledgeBaseArticle(
        req.body,
        userId,
      );

      sendResponse(res, 201, "Article created successfully", article);
    }),
  ];

  
  updateKnowledgeBaseArticle = [
    validateRequest(knowledgeBaseIdParamSchema, "params"),
    validateRequest(updateKnowledgeBaseArticleSchema, "body"),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;
      if (!userId) {
        return next(new AppError("Authentication required", 401));
      }

      
      const userRole = req.user?.role;
      if (userRole !== "admin" && userRole !== "support") {
        return next(
          new AppError("Only admins and support staff can update articles", 403),
        );
      }

      const { articleId } = req.params;
      const article = await supportService.updateKnowledgeBaseArticle(
        articleId,
        req.body,
        userId,
      );

      sendResponse(res, 200, "Article updated successfully", article);
    }),
  ];

  
  deleteKnowledgeBaseArticle = [
    validateRequest(knowledgeBaseIdParamSchema, "params"),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;
      if (!userId) {
        return next(new AppError("Authentication required", 401));
      }

      
      const userRole = req.user?.role;
      if (userRole !== "admin" && userRole !== "support") {
        return next(
          new AppError("Only admins and support staff can delete articles", 403),
        );
      }

      const { articleId } = req.params;
      await supportService.deleteKnowledgeBaseArticle(articleId);

      sendResponse(res, 200, "Article deleted successfully", null);
    }),
  ];

  

  
  getFAQs = [
    validateRequest(getFAQsQuerySchema, "query"),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;
      if (!userId) {
        return next(new AppError("Authentication required", 401));
      }

      const { page, limit, category, search, isPublished } = req.query;

      const result = await supportService.getFAQs({
        page: page ? Number(page) : undefined,
        limit: limit ? Number(limit) : undefined,
        category: category as string | undefined,
        search: search as string | undefined,
        isPublished:
          isPublished === "true"
            ? true
            : isPublished === "false"
              ? false
              : undefined,
      });

      sendResponse(res, 200, "FAQs retrieved successfully", result.faqs, {
        total: result.total,
        hasNext: result.hasMore,
      });
    }),
  ];

  
  getFAQById = [
    validateRequest(faqIdParamSchema, "params"),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;
      if (!userId) {
        return next(new AppError("Authentication required", 401));
      }

      const { faqId } = req.params;
      const faq = await supportService.getFAQById(faqId);

      sendResponse(res, 200, "FAQ retrieved successfully", faq);
    }),
  ];

  
  createFAQ = [
    validateRequest(createFAQSchema, "body"),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;
      if (!userId) {
        return next(new AppError("Authentication required", 401));
      }

      
      const userRole = req.user?.role;
      if (userRole !== "admin" && userRole !== "support") {
        return next(
          new AppError("Only admins and support staff can create FAQs", 403),
        );
      }

      const faq = await supportService.createFAQ(req.body, userId);

      sendResponse(res, 201, "FAQ created successfully", faq);
    }),
  ];

  
  updateFAQ = [
    validateRequest(faqIdParamSchema, "params"),
    validateRequest(updateFAQSchema, "body"),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;
      if (!userId) {
        return next(new AppError("Authentication required", 401));
      }

      
      const userRole = req.user?.role;
      if (userRole !== "admin" && userRole !== "support") {
        return next(
          new AppError("Only admins and support staff can update FAQs", 403),
        );
      }

      const { faqId } = req.params;
      const faq = await supportService.updateFAQ(faqId, req.body, userId);

      sendResponse(res, 200, "FAQ updated successfully", faq);
    }),
  ];

  
  deleteFAQ = [
    validateRequest(faqIdParamSchema, "params"),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;
      if (!userId) {
        return next(new AppError("Authentication required", 401));
      }

      
      const userRole = req.user?.role;
      if (userRole !== "admin" && userRole !== "support") {
        return next(
          new AppError("Only admins and support staff can delete FAQs", 403),
        );
      }

      const { faqId } = req.params;
      await supportService.deleteFAQ(faqId);

      sendResponse(res, 200, "FAQ deleted successfully", null);
    }),
  ];

  

  
  getUserGuides = [
    validateRequest(getUserGuidesQuerySchema, "query"),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;
      if (!userId) {
        return next(new AppError("Authentication required", 401));
      }

      const { page, limit, category, search, targetAudience, isPublished } =
        req.query;

      const result = await supportService.getUserGuides({
        page: page ? Number(page) : undefined,
        limit: limit ? Number(limit) : undefined,
        category: category as string | undefined,
        search: search as string | undefined,
        targetAudience: targetAudience as string | undefined,
        isPublished:
          isPublished === "true"
            ? true
            : isPublished === "false"
              ? false
              : undefined,
      });

      sendResponse(res, 200, "Guides retrieved successfully", result.guides, {
        total: result.total,
        hasNext: result.hasMore,
      });
    }),
  ];

  
  getUserGuideById = [
    validateRequest(userGuideIdParamSchema, "params"),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;
      if (!userId) {
        return next(new AppError("Authentication required", 401));
      }

      const { guideId } = req.params;
      const guide = await supportService.getUserGuideById(guideId);

      sendResponse(res, 200, "Guide retrieved successfully", guide);
    }),
  ];

  
  createUserGuide = [
    validateRequest(createUserGuideSchema, "body"),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;
      if (!userId) {
        return next(new AppError("Authentication required", 401));
      }

      
      const userRole = req.user?.role;
      if (userRole !== "admin" && userRole !== "support") {
        return next(
          new AppError("Only admins and support staff can create guides", 403),
        );
      }

      const guide = await supportService.createUserGuide(req.body, userId);

      sendResponse(res, 201, "Guide created successfully", guide);
    }),
  ];

  
  updateUserGuide = [
    validateRequest(userGuideIdParamSchema, "params"),
    validateRequest(updateUserGuideSchema, "body"),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;
      if (!userId) {
        return next(new AppError("Authentication required", 401));
      }

      
      const userRole = req.user?.role;
      if (userRole !== "admin" && userRole !== "support") {
        return next(
          new AppError("Only admins and support staff can update guides", 403),
        );
      }

      const { guideId } = req.params;
      const guide = await supportService.updateUserGuide(
        guideId,
        req.body,
        userId,
      );

      sendResponse(res, 200, "Guide updated successfully", guide);
    }),
  ];

  
  deleteUserGuide = [
    validateRequest(userGuideIdParamSchema, "params"),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;
      if (!userId) {
        return next(new AppError("Authentication required", 401));
      }

      
      const userRole = req.user?.role;
      if (userRole !== "admin" && userRole !== "support") {
        return next(
          new AppError("Only admins and support staff can delete guides", 403),
        );
      }

      const { guideId } = req.params;
      await supportService.deleteUserGuide(guideId);

      sendResponse(res, 200, "Guide deleted successfully", null);
    }),
  ];
}

export const supportController = new SupportController();

