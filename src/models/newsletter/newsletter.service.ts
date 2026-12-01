
import crypto from "crypto";
import { SortOrder } from "mongoose";
import { AppError } from "../../shared/utils/AppError";
import { emailService } from "../../shared/utils/email";
import { getNewsletterTemplate } from "../../shared/utils/newsletterTemplate";
import { IBulkEmailRequest } from "./newsletter.interface";
import { MailLog, Subscriber } from "./newsletter.model";

const subscribe = async (email: string) => {
  const existing = await Subscriber.findOne({ email });
  if (existing) {
    if (existing.status === "unsubscribed") {
      existing.status = "active";
      if (!existing.unsubscribeToken) {
        existing.unsubscribeToken = crypto.randomBytes(32).toString("hex");
      }
      await existing.save();
      return existing;
    }
    return existing; 
  }

  const unsubscribeToken = crypto.randomBytes(32).toString("hex");
  const newSubscriber = await Subscriber.create({ email, status: "active", unsubscribeToken });
  return newSubscriber;
};

const getAllSubscribers = async (query: Record<string, unknown>) => {
  const { searchTerm, status, sort, page = 1, limit = 10 } = query;
  const filter: Record<string, unknown> = {};

  if (searchTerm) {
    filter.email = { $regex: searchTerm, $options: "i" };
  }
  if (status && status !== "all") {
    filter.status = status;
  }

  const pageNumber = Number(page);
  const limitNumber = Number(limit);
  const skip = (pageNumber - 1) * limitNumber;

  const sortConditions: { [key: string]: SortOrder } = sort
    ? { [(sort as string).replace("-", "")]: (sort as string).startsWith("-") ? -1 : 1 }
    : { createdAt: -1 };

  const result = await Subscriber.find(filter)
    .sort(sortConditions)
    .skip(skip)
    .limit(limitNumber);

  const total = await Subscriber.countDocuments(filter);

  return {
    meta: {
      page: pageNumber,
      limit: limitNumber,
      total,
      totalPage: Math.ceil(total / limitNumber),
    },
    data: result,
  };
};

const updateSubscriberStatus = async (id: string, status: "active" | "unsubscribed") => {
  return await Subscriber.findByIdAndUpdate(id, { status }, { new: true });
};

const deleteSubscriber = async (id: string) => {
  return await Subscriber.findByIdAndDelete(id);
};

const unsubscribeByToken = async (token: string) => {
  const subscriber = await Subscriber.findOne({ unsubscribeToken: token });
  if (!subscriber) {
    throw new AppError("Invalid unsubscribe token", 400);
  }
  subscriber.status = "unsubscribed";
  await subscriber.save();
  return { email: subscriber.email, message: "Unsubscribed successfully" };
};

const getMailLogs = async (query: Record<string, unknown>) => {
  const { page = 1, limit = 10 } = query;
  const pageNumber = Number(page);
  const limitNumber = Number(limit);
  const skip = (pageNumber - 1) * limitNumber;

  const logs = await MailLog.find()
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limitNumber);

  const total = await MailLog.countDocuments();

  return {
    meta: {
      page: pageNumber,
      limit: limitNumber,
      total,
      totalPage: Math.ceil(total / limitNumber),
    },
    data: logs,
  };
};

const sendBulkEmail = async (authUserId: string, payload: IBulkEmailRequest) => {
  
  const baseUrl = process.env.API_BASE_URL || "http://localhost:5000";

  if (payload.testEmail) {
    
    const mockUnsubscribeLink = `${baseUrl}/api/newsletter/unsubscribe/test-token`;
    const html = getNewsletterTemplate(payload.content, mockUnsubscribeLink);

    await emailService.sendEmail({
      to: payload.testEmail,
      subject: `[TEST] ${payload.subject}`,
      html: html,
    });
    return { count: 1, message: "Test email sent" };
  }

  
  
  const subscribers = await Subscriber.find({ status: "active" }).select("email unsubscribeToken");

  
  const batchSize = 20;
  for (let i = 0; i < subscribers.length; i += batchSize) {
    const batch = subscribers.slice(i, i + batchSize);

    const promises = batch.map((sub) => {
      const unsubscribeLink = `${baseUrl}/api/newsletter/unsubscribe/${sub.unsubscribeToken}`;
      const html = getNewsletterTemplate(payload.content, unsubscribeLink);

      return emailService.sendEmail({
        to: sub.email,
        subject: payload.subject,
        html: html
      }).catch(err => console.error(`Failed to send to ${sub.email}`, err));
    });

    await Promise.all(promises);
  }

  
  await MailLog.create({
    subject: payload.subject,
    content: payload.content, 
    recipientCount: subscribers.length,
    status: "sent",
    sentBy: authUserId,
  });

  return { count: subscribers.length, message: "Bulk email sent" };
};

export const NewsletterService = {
  subscribe,
  getAllSubscribers,
  updateSubscriberStatus,
  deleteSubscriber,
  sendBulkEmail,
  unsubscribeByToken,
  getMailLogs,
};
