

import { model, models, Schema } from "mongoose";
import {
  IFAQDocument,
  IKnowledgeBaseArticleDocument,
  ISupportTicketDocument,
  IUserGuideDocument,
} from "./support.interface";



const KnowledgeBaseArticleSchema = new Schema<IKnowledgeBaseArticleDocument>(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      maxlength: [200, "Title cannot exceed 200 characters"],
    },
    content: {
      type: String,
      required: [true, "Content is required"],
      trim: true,
    },
    category: {
      type: String,
      enum: {
        values: ["general", "booking", "payment", "property", "account", "technical"],
        message: "Invalid category",
      },
      required: [true, "Category is required"],
      index: true,
    },
    tags: {
      type: [String],
      default: [],
    },
    views: {
      type: Number,
      default: 0,
    },
    isPublished: {
      type: Boolean,
      default: false,
      index: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Created by is required"],
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        ret.id = ret._id;
        delete (ret as any)._id;
        delete (ret as any).__v;
        return ret;
      },
    },
  }
);


KnowledgeBaseArticleSchema.index({ category: 1, isPublished: 1, createdAt: -1 });
KnowledgeBaseArticleSchema.index({ title: "text", content: "text" });



const FAQSchema = new Schema<IFAQDocument>(
  {
    question: {
      type: String,
      required: [true, "Question is required"],
      trim: true,
      maxlength: [500, "Question cannot exceed 500 characters"],
    },
    answer: {
      type: String,
      required: [true, "Answer is required"],
      trim: true,
    },
    category: {
      type: String,
      enum: {
        values: ["general", "booking", "payment", "property", "account"],
        message: "Invalid category",
      },
      required: [true, "Category is required"],
      index: true,
    },
    order: {
      type: Number,
      default: 0,
    },
    isPublished: {
      type: Boolean,
      default: false,
      index: true,
    },
    views: {
      type: Number,
      default: 0,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Created by is required"],
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        ret.id = ret._id;
        delete (ret as any)._id;
        delete (ret as any).__v;
        return ret;
      },
    },
  }
);


FAQSchema.index({ category: 1, isPublished: 1, order: 1 });
FAQSchema.index({ question: "text", answer: "text" });



const UserGuideSchema = new Schema<IUserGuideDocument>(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      maxlength: [200, "Title cannot exceed 200 characters"],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, "Description cannot exceed 500 characters"],
    },
    content: {
      type: String,
      required: [true, "Content is required"],
      trim: true,
    },
    category: {
      type: String,
      enum: {
        values: ["getting-started", "booking", "payment", "property", "account"],
        message: "Invalid category",
      },
      required: [true, "Category is required"],
      index: true,
    },
    targetAudience: {
      type: String,
      enum: {
        values: ["tenant", "landlord", "all"],
        message: "Invalid target audience",
      },
      default: "all",
      index: true,
    },
    isPublished: {
      type: Boolean,
      default: false,
      index: true,
    },
    views: {
      type: Number,
      default: 0,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Created by is required"],
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        ret.id = ret._id;
        delete (ret as any)._id;
        delete (ret as any).__v;
        return ret;
      },
    },
  }
);


UserGuideSchema.index({ category: 1, targetAudience: 1, isPublished: 1, createdAt: -1 });
UserGuideSchema.index({ title: "text", description: "text", content: "text" });



const SupportTicketSchema = new Schema<ISupportTicketDocument>(
  {
    subject: {
      type: String,
      required: [true, "Subject is required"],
      trim: true,
      maxlength: [200, "Subject cannot exceed 200 characters"],
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
    },
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: ["open", "in_progress", "resolved", "closed"],
      default: "open",
      index: true,
    },
    priority: {
      type: String,
      enum: ["low", "medium", "high", "urgent"],
      default: "low",
      index: true,
    },
    category: {
      type: String,
      required: true,
      index: true,
    },
    images: {
      type: [String],
      default: [],
    },
    assignedTo: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        ret.id = ret._id;
        delete (ret as any)._id;
        delete (ret as any).__v;
        return ret;
      },
    },
  }
);

SupportTicketSchema.index({ status: 1, priority: 1, createdAt: -1 });
SupportTicketSchema.index({ subject: "text", description: "text" });


export const SupportTicket =
  models.SupportTicket ||
  model<ISupportTicketDocument>("SupportTicket", SupportTicketSchema);

export const KnowledgeBaseArticle =
  models.KnowledgeBaseArticle ||
  model<IKnowledgeBaseArticleDocument>(
    "KnowledgeBaseArticle",
    KnowledgeBaseArticleSchema
  );

export const FAQ = models.FAQ || model<IFAQDocument>("FAQ", FAQSchema);

export const UserGuide =
  models.UserGuide ||
  model<IUserGuideDocument>("UserGuide", UserGuideSchema);

