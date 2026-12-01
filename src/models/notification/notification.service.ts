

import { Types } from "mongoose";
import { AppError } from "../../shared/utils/AppError";
import { firebaseAdmin } from "../../shared/utils/firebaseAdmin";
import { User } from "../user/user.models";
import {
  ICreateNotificationRequest,
  IGetNotificationsOptions,
  INotificationDocument,
  INotificationResponse,
  INotificationStats,
  NotificationType,
} from "./notification.interface";
import { Notification } from "./notification.model";

import { getIO, isUserOnline } from "../../socket";

class NotificationService {
  
  async createNotification(
    data: ICreateNotificationRequest,
  ): Promise<INotificationDocument> {
    const notification = await Notification.create({
      recipient: new Types.ObjectId(data.recipient),
      sender: data.sender ? new Types.ObjectId(data.sender) : undefined,
      type: data.type,
      title: data.title,
      message: data.message,
      link: data.link,
      data: data.data,
      unsubscribeToken: crypto.randomBytes(32).toString("hex"), 
    });

    
    try {
      const io = getIO();
      if (isUserOnline(data.recipient)) {
        io.to(data.recipient).emit("new_notification", notification);
        
        const count = await this.getUnreadCount(data.recipient);
        io.to(data.recipient).emit("notification_count", { count });
      }
    } catch (err) {
      
      console.log("Socket emit failed or socket not init:", err);
    }

    
    this.sendPushNotification(data.recipient, data.title, data.message, data.data).catch(err => {
      console.error("Error sending push notification:", err);
    });

    return notification;
  }

  
  async sendPushNotification(
    userId: string,
    title: string,
    body: string,
    data?: Record<string, any>
  ): Promise<void> {
    if (!firebaseAdmin) return;

    try {
      const user = await User.findById(userId).select("fcmToken").lean();
      if (!user?.fcmToken) {
        return;
      }

      const message: any = {
        notification: {
          title,
          body,
        },
        token: user.fcmToken,
      };

      if (data) {
        
        const stringifiedData: Record<string, string> = {};
        Object.keys(data).forEach(key => {
          stringifiedData[key] = String(data[key]);
        });
        message.data = stringifiedData;
      }

      await firebaseAdmin.messaging().send(message);
      console.log(`Push notification sent to user ${userId}`);
    } catch (error) {
      console.error("Firebase push notification failed:", error);
    }
  }

  
  async createBulkNotifications(
    userIds: string[],
    notification: Omit<ICreateNotificationRequest, "userId">,
  ): Promise<INotificationDocument[]> {
    const notifications = userIds.map((userId) => ({
      userId: new Types.ObjectId(userId),
      ...notification,
    }));

    return Notification.insertMany(notifications);
  }

  
  async getNotifications(
    userId: string,
    options: IGetNotificationsOptions = {},
  ): Promise<{
    notifications: INotificationResponse[];
    total: number;
    hasMore: boolean;
  }> {
    const { page = 1, limit = 20, unreadOnly = false, type } = options;
    const skip = (page - 1) * limit;

    
    const query: Record<string, unknown> = {
      recipient: new Types.ObjectId(userId),
    };

    if (unreadOnly) {
      query.isRead = false;
    }

    if (type) {
      query.type = type;
    }

    
    const [notifications, total] = await Promise.all([
      Notification.find(query)
        .populate("sender", "name email profileImage") 
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Notification.countDocuments(query),
    ]);

    return {
      notifications: notifications.map((n) => this.formatNotification(n)),
      total,
      hasMore: skip + notifications.length < total,
    };
  }

  
  async getUnreadCount(userId: string): Promise<number> {
    return Notification.countDocuments({
      recipient: new Types.ObjectId(userId),
      isRead: false,
    });
  }

  
  async markAsRead(
    notificationId: string,
    userId: string,
  ): Promise<INotificationDocument | null> {
    const notification = await Notification.findOneAndUpdate(
      {
        _id: notificationId,
        recipient: new Types.ObjectId(userId),
      },
      {
        $set: {
          isRead: true,
          readAt: new Date(),
        },
      },
      { new: true },
    );

    if (!notification) {
      throw new AppError("Notification not found", 404);
    }

    return notification;
  }

  
  async markAllAsRead(userId: string): Promise<number> {
    const result = await Notification.updateMany(
      {
        recipient: new Types.ObjectId(userId),
        isRead: false,
      },
      {
        $set: {
          isRead: true,
          readAt: new Date(),
        },
      },
    );

    return result.modifiedCount;
  }

  
  async deleteNotification(
    notificationId: string,
    userId: string,
  ): Promise<void> {
    const result = await Notification.deleteOne({
      _id: notificationId,
      recipient: new Types.ObjectId(userId),
    });

    if (result.deletedCount === 0) {
      throw new AppError("Notification not found", 404);
    }
  }

  
  async clearAllNotifications(userId: string): Promise<number> {
    const result = await Notification.deleteMany({
      recipient: new Types.ObjectId(userId),
    });

    return result.deletedCount;
  }

  
  async getNotificationStats(userId: string): Promise<INotificationStats> {
    const stats = await Notification.aggregate([
      { $match: { recipient: new Types.ObjectId(userId) } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          unread: {
            $sum: { $cond: [{ $eq: ["$isRead", false] }, 1, 0] },
          },
        },
      },
    ]);

    const byTypeStats = await Notification.aggregate([
      { $match: { recipient: new Types.ObjectId(userId) } },
      {
        $group: {
          _id: "$type",
          count: { $sum: 1 },
        },
      },
    ]);

    const byType: Record<NotificationType, number> = {
      message: 0,
      booking: 0,
      payment: 0,
      property: 0,
      maintenance: 0,
      system: 0,
    };

    byTypeStats.forEach((stat) => {
      byType[stat._id as NotificationType] = stat.count;
    });

    return {
      total: stats[0]?.total || 0,
      unread: stats[0]?.unread || 0,
      byType,
    };
  }

  
  formatNotification(notification: any): INotificationResponse {
    return {
      id: notification._id?.toString() || notification.id,
      type: notification.type,
      title: notification.title,
      message: notification.message,
      data: notification.data,
      isRead: notification.isRead,
      readAt: notification.readAt,
      createdAt: notification.createdAt,
    };
  }
}

export const notificationService = new NotificationService();
