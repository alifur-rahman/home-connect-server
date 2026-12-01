

import { z } from "zod";


const objectIdPattern = /^[0-9a-fA-F]{24}$/;


const knowledgeBaseCategories = [
  "general",
  "booking",
  "payment",
  "property",
  "account",
  "technical",
] as const;

const faqCategories = [
  "general",
  "booking",
  "payment",
  "property",
  "account",
] as const;

const guideCategories = [
  "getting-started",
  "booking",
  "payment",
  "property",
  "account",
] as const;

const targetAudiences = ["tenant", "landlord", "all"] as const;


const ticketPriorities = ["low", "medium", "high", "urgent"] as const;
const ticketStatuses = ["open", "in_progress", "resolved", "closed"] as const;



export const knowledgeBaseIdParamSchema = z.object({
  articleId: z
    .string()
    .regex(objectIdPattern, "Invalid article ID format"),
});

export const getKnowledgeBaseArticlesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20).optional(),
  category: z.enum(knowledgeBaseCategories).optional(),
  search: z.string().optional(),
  isPublished: z.enum(["true", "false"]).optional(),
});

export const createKnowledgeBaseArticleSchema = z.object({
  title: z
    .string()
    .min(1, "Title is required")
    .max(200, "Title cannot exceed 200 characters"),
  content: z.string().min(1, "Content is required"),
  category: z.enum(knowledgeBaseCategories),
  tags: z.array(z.string()).optional().default([]),
  isPublished: z.boolean().optional().default(false),
});

export const updateKnowledgeBaseArticleSchema = z.object({
  title: z
    .string()
    .min(1, "Title is required")
    .max(200, "Title cannot exceed 200 characters")
    .optional(),
  content: z.string().min(1, "Content is required").optional(),
  category: z.enum(knowledgeBaseCategories).optional(),
  tags: z.array(z.string()).optional(),
  isPublished: z.boolean().optional(),
});



export const faqIdParamSchema = z.object({
  faqId: z.string().regex(objectIdPattern, "Invalid FAQ ID format"),
});

export const getFAQsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20).optional(),
  category: z.enum(faqCategories).optional(),
  search: z.string().optional(),
  isPublished: z.enum(["true", "false"]).optional(),
});

export const createFAQSchema = z.object({
  question: z
    .string()
    .min(1, "Question is required")
    .max(500, "Question cannot exceed 500 characters"),
  answer: z.string().min(1, "Answer is required"),
  category: z.enum(faqCategories),
  order: z.number().int().min(0).optional().default(0),
  isPublished: z.boolean().optional().default(true),
});

export const updateFAQSchema = z.object({
  question: z
    .string()
    .min(1, "Question is required")
    .max(500, "Question cannot exceed 500 characters")
    .optional(),
  answer: z.string().min(1, "Answer is required").optional(),
  category: z.enum(faqCategories).optional(),
  order: z.number().int().min(0).optional(),
  isPublished: z.boolean().optional(),
});



export const userGuideIdParamSchema = z.object({
  guideId: z.string().regex(objectIdPattern, "Invalid guide ID format"),
});

export const getUserGuidesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20).optional(),
  category: z.enum(guideCategories).optional(),
  search: z.string().optional(),
  targetAudience: z.enum(targetAudiences).optional(),
  isPublished: z.enum(["true", "false"]).optional(),
});

export const createUserGuideSchema = z.object({
  title: z
    .string()
    .min(1, "Title is required")
    .max(200, "Title cannot exceed 200 characters"),
  description: z
    .string()
    .max(500, "Description cannot exceed 500 characters")
    .optional(),
  content: z.string().min(1, "Content is required"),
  category: z.enum(guideCategories),
  targetAudience: z.enum(targetAudiences).optional().default("all"),
  isPublished: z.boolean().optional().default(true),
});

export const updateUserGuideSchema = z.object({
  title: z
    .string()
    .min(1, "Title is required")
    .max(200, "Title cannot exceed 200 characters")
    .optional(),
  description: z
    .string()
    .max(500, "Description cannot exceed 500 characters")
    .optional(),
  content: z.string().min(1, "Content is required").optional(),
  category: z.enum(guideCategories).optional(),
  targetAudience: z.enum(targetAudiences).optional(),
  isPublished: z.boolean().optional(),
});





export const ticketIdParamSchema = z.object({
  ticketId: z.string().regex(objectIdPattern, "Invalid ticket ID format"),
});

export const getTicketsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20).optional(),
  status: z.enum(ticketStatuses).optional().or(z.literal("all")),
  priority: z.enum(ticketPriorities).optional().or(z.literal("all")),
  search: z.string().optional(),
  userId: z.string().regex(objectIdPattern, "Invalid user ID").optional(),
  assignedTo: z.string().regex(objectIdPattern, "Invalid staff ID").optional(),
});

export const createTicketSchema = z.object({
  subject: z
    .string()
    .min(1, "Subject is required")
    .max(200, "Subject cannot exceed 200 characters"),
  description: z.string().min(1, "Description is required"),
  priority: z.enum(ticketPriorities),
  category: z.string().min(1, "Category is required"),
  images: z.array(z.string().url()).optional(),
});

export const updateTicketSchema = z.object({
  status: z.enum(ticketStatuses).optional(),
  priority: z.enum(ticketPriorities).optional(),
  assignedTo: z.string().regex(objectIdPattern, "Invalid staff ID").optional(),
  reply: z.string().optional(), 
});


export type KnowledgeBaseIdParam = z.infer<typeof knowledgeBaseIdParamSchema>;
export type GetKnowledgeBaseArticlesQuery = z.infer<
  typeof getKnowledgeBaseArticlesQuerySchema
>;
export type CreateKnowledgeBaseArticleInput = z.infer<
  typeof createKnowledgeBaseArticleSchema
>;
export type UpdateKnowledgeBaseArticleInput = z.infer<
  typeof updateKnowledgeBaseArticleSchema
>;

export type FAQIdParam = z.infer<typeof faqIdParamSchema>;
export type GetFAQsQuery = z.infer<typeof getFAQsQuerySchema>;
export type CreateFAQInput = z.infer<typeof createFAQSchema>;
export type UpdateFAQInput = z.infer<typeof updateFAQSchema>;

export type UserGuideIdParam = z.infer<typeof userGuideIdParamSchema>;
export type GetUserGuidesQuery = z.infer<typeof getUserGuidesQuerySchema>;
export type CreateUserGuideInput = z.infer<typeof createUserGuideSchema>;
export type UpdateUserGuideInput = z.infer<typeof updateUserGuideSchema>;

export type TicketIdParam = z.infer<typeof ticketIdParamSchema>;
export type GetTicketsQuery = z.infer<typeof getTicketsQuerySchema>;
export type CreateTicketInput = z.infer<typeof createTicketSchema>;
export type UpdateTicketInput = z.infer<typeof updateTicketSchema>;

