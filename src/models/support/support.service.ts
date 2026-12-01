

import { FilterQuery, Types } from "mongoose";
import { AppError } from "../../shared/utils/AppError";
import {
  ICreateFAQRequest,
  ICreateKnowledgeBaseArticleRequest,
  ICreateTicketRequest,
  ICreateUserGuideRequest,
  IFAQDocument,
  IFAQResponse,
  IGetSupportContentOptions,
  IGetTicketsOptions,
  IKnowledgeBaseArticleDocument,
  IKnowledgeBaseArticleResponse,
  ISupportTicketDocument,
  IUpdateFAQRequest,
  IUpdateKnowledgeBaseArticleRequest,
  IUpdateTicketRequest,
  IUpdateUserGuideRequest,
  IUserGuideDocument,
  IUserGuideResponse,
} from "./support.interface";
import {
  FAQ,
  KnowledgeBaseArticle,
  SupportTicket,
  UserGuide,
} from "./support.model";

class SupportService {



  async createTicket(
    data: ICreateTicketRequest,
    userId: string
  ): Promise<ISupportTicketDocument> {
    const ticket = await SupportTicket.create({
      ...data,
      user: new Types.ObjectId(userId),
    });
    return ticket;
  }


  async getTickets(
    options: IGetTicketsOptions = {}
  ): Promise<{
    tickets: ISupportTicketDocument[];
    total: number;
    hasMore: boolean;
  }> {
    const { page = 1, limit = 20, status, priority, search, userId, assignedTo } = options;
    const skip = (page - 1) * limit;

    const query: Record<string, unknown> = {};

    if (userId) query.user = new Types.ObjectId(userId);
    if (assignedTo) query.assignedTo = new Types.ObjectId(assignedTo);
    if (status && status !== "all") query.status = status;
    if (priority && priority !== "all") query.priority = priority;

    if (search) {
      query.$text = { $search: search };
    }

    const [tickets, total] = await Promise.all([
      SupportTicket.find(query)
        .populate("user", "name email")
        .populate("assignedTo", "name email")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      SupportTicket.countDocuments(query),
    ]);

    return {
      tickets: tickets as unknown as ISupportTicketDocument[],
      total,
      hasMore: skip + tickets.length < total,
    };
  }


  async getTicketById(ticketId: string): Promise<ISupportTicketDocument> {
    const ticket = await SupportTicket.findById(ticketId)
      .populate("user", "name email")
      .populate("assignedTo", "name email")
      .lean();

    if (!ticket) {
      throw new AppError("Ticket not found", 404);
    }

    return ticket as unknown as ISupportTicketDocument;
  }


  async updateTicket(
    ticketId: string,
    data: IUpdateTicketRequest,
    userId: string
  ): Promise<ISupportTicketDocument> {
    const updateData: Record<string, unknown> = { ...data };


    if (data.assignedTo) {
      updateData.assignedTo = new Types.ObjectId(data.assignedTo);
    }

    const ticket = await SupportTicket.findByIdAndUpdate(
      ticketId,
      updateData,
      { new: true }
    )
      .populate("user", "name email")
      .populate("assignedTo", "name email");

    if (!ticket) {
      throw new AppError("Ticket not found", 404);
    }

    return ticket;
  }




  async getKnowledgeBaseArticles(
    options: IGetSupportContentOptions = {},
  ): Promise<{
    articles: IKnowledgeBaseArticleResponse[];
    total: number;
    hasMore: boolean;
  }> {
    const { page = 1, limit = 20, category, search, isPublished } = options;
    const skip = (page - 1) * limit;


    const query: FilterQuery<any> = {};

    if (category && category !== "all") {
      query.category = category;
    }

    if (isPublished !== undefined) {
      query.isPublished = String(isPublished) === "true";
    }


    if (search) {
      query.$text = { $search: search };
    }


    const [articles, total] = await Promise.all([
      KnowledgeBaseArticle.find(query)
        .sort(search ? { score: { $meta: "textScore" } } : { createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      KnowledgeBaseArticle.countDocuments(query),
    ]);

    return {
      articles: articles.map((article) => this.formatKnowledgeBaseArticle(article)),
      total,
      hasMore: skip + articles.length < total,
    };
  }


  async getKnowledgeBaseArticleById(
    articleId: string,
  ): Promise<IKnowledgeBaseArticleResponse> {
    const article = await KnowledgeBaseArticle.findById(articleId).lean();

    if (!article) {
      throw new AppError("Article not found", 404);
    }


    await KnowledgeBaseArticle.findByIdAndUpdate(articleId, {
      $inc: { views: 1 },
    });

    return this.formatKnowledgeBaseArticle(article);
  }


  async createKnowledgeBaseArticle(
    data: ICreateKnowledgeBaseArticleRequest,
    userId: string,
  ): Promise<IKnowledgeBaseArticleDocument> {
    const article = await KnowledgeBaseArticle.create({
      ...data,
      tags: data.tags || [],
      createdBy: new Types.ObjectId(userId),
    });

    return article;
  }


  async updateKnowledgeBaseArticle(
    articleId: string,
    data: IUpdateKnowledgeBaseArticleRequest,
    userId: string,
  ): Promise<IKnowledgeBaseArticleDocument> {
    const article = await KnowledgeBaseArticle.findByIdAndUpdate(
      articleId,
      {
        ...data,
        updatedBy: new Types.ObjectId(userId),
      },
      { new: true },
    );

    if (!article) {
      throw new AppError("Article not found", 404);
    }

    return article;
  }


  async deleteKnowledgeBaseArticle(articleId: string): Promise<void> {
    const result = await KnowledgeBaseArticle.findByIdAndDelete(articleId);

    if (!result) {
      throw new AppError("Article not found", 404);
    }
  }


  formatKnowledgeBaseArticle(article: any): IKnowledgeBaseArticleResponse {
    return {
      id: article._id?.toString() || article.id,
      title: article.title,
      content: article.content,
      category: article.category,
      tags: article.tags || [],
      views: article.views || 0,
      isPublished: article.isPublished,
      createdAt: article.createdAt,
      updatedAt: article.updatedAt,
    };
  }




  async getFAQs(
    options: IGetSupportContentOptions = {},
  ): Promise<{
    faqs: IFAQResponse[];
    total: number;
    hasMore: boolean;
  }> {
    const { page = 1, limit = 20, category, search, isPublished } = options;
    const skip = (page - 1) * limit;


    const query: Record<string, unknown> = {};

    if (category && category !== "all") {
      query.category = category;
    }

    if (isPublished !== undefined) {
      query.isPublished = String(isPublished) === "true";
    }


    if (search) {
      query.$text = { $search: search };
    }


    const [faqs, total] = await Promise.all([
      FAQ.find(query)
        .sort(
          search
            ? { score: { $meta: "textScore" } }
            : { order: 1, createdAt: -1 },
        )
        .skip(skip)
        .limit(limit)
        .lean(),
      FAQ.countDocuments(query),
    ]);

    return {
      faqs: faqs.map((faq) => this.formatFAQ(faq)),
      total,
      hasMore: skip + faqs.length < total,
    };
  }


  async getFAQById(faqId: string): Promise<IFAQResponse> {
    const faq = await FAQ.findById(faqId).lean();

    if (!faq) {
      throw new AppError("FAQ not found", 404);
    }


    await FAQ.findByIdAndUpdate(faqId, {
      $inc: { views: 1 },
    });

    return this.formatFAQ(faq);
  }


  async createFAQ(
    data: ICreateFAQRequest,
    userId: string,
  ): Promise<IFAQDocument> {
    const faq = await FAQ.create({
      ...data,
      order: data.order || 0,
      createdBy: new Types.ObjectId(userId),
    });

    return faq;
  }


  async updateFAQ(
    faqId: string,
    data: IUpdateFAQRequest,
    userId: string,
  ): Promise<IFAQDocument> {
    const faq = await FAQ.findByIdAndUpdate(
      faqId,
      {
        ...data,
        updatedBy: new Types.ObjectId(userId),
      },
      { new: true },
    );

    if (!faq) {
      throw new AppError("FAQ not found", 404);
    }

    return faq;
  }


  async deleteFAQ(faqId: string): Promise<void> {
    const result = await FAQ.findByIdAndDelete(faqId);

    if (!result) {
      throw new AppError("FAQ not found", 404);
    }
  }


  formatFAQ(faq: any): IFAQResponse {
    return {
      id: faq._id?.toString() || faq.id,
      question: faq.question,
      answer: faq.answer,
      category: faq.category,
      order: faq.order || 0,
      isPublished: faq.isPublished,
      views: faq.views || 0,
      createdAt: faq.createdAt,
      updatedAt: faq.updatedAt,
    };
  }




  async getUserGuides(
    options: IGetSupportContentOptions & { targetAudience?: string } = {},
  ): Promise<{
    guides: IUserGuideResponse[];
    total: number;
    hasMore: boolean;
  }> {
    const {
      page = 1,
      limit = 20,
      category,
      search,
      targetAudience,
      isPublished,
    } = options;
    const skip = (page - 1) * limit;


    const query: Record<string, unknown> = {};

    if (category && category !== "all") {
      query.category = category;
    }

    if (targetAudience && targetAudience !== "all") {
      query.$or = [
        { targetAudience: targetAudience },
        { targetAudience: "all" },
      ];
    }

    if (isPublished !== undefined) {
      query.isPublished = String(isPublished) === "true";
    }


    if (search) {
      query.$text = { $search: search };
    }


    const [guides, total] = await Promise.all([
      UserGuide.find(query)
        .sort(
          search
            ? { score: { $meta: "textScore" } }
            : { createdAt: -1 },
        )
        .skip(skip)
        .limit(limit)
        .lean(),
      UserGuide.countDocuments(query),
    ]);

    return {
      guides: guides.map((guide) => this.formatUserGuide(guide)),
      total,
      hasMore: skip + guides.length < total,
    };
  }


  async getUserGuideById(guideId: string): Promise<IUserGuideResponse> {
    const guide = await UserGuide.findById(guideId).lean();

    if (!guide) {
      throw new AppError("Guide not found", 404);
    }


    await UserGuide.findByIdAndUpdate(guideId, {
      $inc: { views: 1 },
    });

    return this.formatUserGuide(guide);
  }


  async createUserGuide(
    data: ICreateUserGuideRequest,
    userId: string,
  ): Promise<IUserGuideDocument> {
    const guide = await UserGuide.create({
      ...data,
      targetAudience: data.targetAudience || "all",
      createdBy: new Types.ObjectId(userId),
    });

    return guide;
  }


  async updateUserGuide(
    guideId: string,
    data: IUpdateUserGuideRequest,
    userId: string,
  ): Promise<IUserGuideDocument> {
    const guide = await UserGuide.findByIdAndUpdate(
      guideId,
      {
        ...data,
        updatedBy: new Types.ObjectId(userId),
      },
      { new: true },
    );

    if (!guide) {
      throw new AppError("Guide not found", 404);
    }

    return guide;
  }


  async deleteUserGuide(guideId: string): Promise<void> {
    const result = await UserGuide.findByIdAndDelete(guideId);

    if (!result) {
      throw new AppError("Guide not found", 404);
    }
  }


  formatUserGuide(guide: any): IUserGuideResponse {
    return {
      id: guide._id?.toString() || guide.id,
      title: guide.title,
      description: guide.description,
      content: guide.content,
      category: guide.category,
      targetAudience: guide.targetAudience || "all",
      isPublished: guide.isPublished,
      views: guide.views || 0,
      createdAt: guide.createdAt,
      updatedAt: guide.updatedAt,
    };
  }
}

export const supportService = new SupportService();

