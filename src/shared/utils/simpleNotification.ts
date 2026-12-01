
import { notificationService } from "../../models/notification/notification.service";
import { User } from "../../models/user/user.models";
import { emailService } from "./email";

export class SimpleNotificationService {
  /**
   * Send a system notification and an email notification simultaneously.
   * This handles the boilerplate of fetching user email and wrapping in try-catch.
   */
  static async send(params: {
    recipientId: string;
    senderId?: string;
    title: string;
    message: string;
    link?: string;
    type?: string;
    data?: any;
  }) {
    try {
      // 1. Send System Notification
      await notificationService.createNotification({
        recipient: params.recipientId,
        sender: params.senderId || params.recipientId, // Self-sender if not provided
        type: (params.type || 'system') as any,
        title: params.title,
        message: params.message,
        link: params.link,
        data: params.data
      }).catch(err => console.error("System notification failed:", err));

      // 2. Fetch User Email and Send Email
      const recipient = await User.findById(params.recipientId).select('email name');
      if (recipient?.email) {
        await emailService.sendEmail({
          to: recipient.email,
          subject: params.title,
          html: `
            <div style="font-family: Arial, sans-serif; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
              <h2 style="color: #2563eb;">${params.title}</h2>
              <p>Hello ${recipient.name || 'User'},</p>
              <p>${params.message}</p>
              ${params.link ? `<p><a href="${process.env.CLIENT_URL || 'http://localhost:3000'}${params.link}" style="display: inline-block; padding: 10px 20px; background-color: #2563eb; color: white; text-decoration: none; border-radius: 5px;">View Details</a></p>` : ''}
              <p style="color: #666; font-size: 12px; margin-top: 20px;">This is an automated notification from HomeConnect.</p>
            </div>
          `
        }).catch(err => console.error("Email notification failed:", err));
      }
    } catch (error) {
      console.error("[SimpleNotification] Global error:", error);
    }
  }
}
