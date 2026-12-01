

import http from "http";
import jwt from "jsonwebtoken";
import { Server, Socket } from "socket.io";
import { ITokenPayload } from "../models/auth/auth.interface";
import { chatService } from "../models/chat/chat.service";
import { NotificationType } from "../models/notification/notification.interface";
import { notificationService } from "../models/notification/notification.service";
import JWT_CONFIG from "../shared/config/jwt.config";


interface AuthenticatedSocket extends Socket {
  user?: ITokenPayload;
}


const activeUsers = new Map<string, string>(); 

let io: Server;


export const initializeSocket = (server: http.Server): Server => {
  io = new Server(server, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
    
    pingTimeout: 60000,
    pingInterval: 25000,
  });

  
  
  
  
  io.use((socket: AuthenticatedSocket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        socket.handshake.headers?.authorization?.replace("Bearer ", "");

      if (!token) {
        return next(new Error("Authentication required"));
      }

      const decoded = jwt.verify(
        token,
        JWT_CONFIG.access.secret,
      ) as ITokenPayload;
      socket.user = decoded;
      next();
    } catch (error) {
      next(new Error("Invalid token"));
    }
  });

  
  
  
  io.on("connection", (socket: AuthenticatedSocket) => {
    const userId = socket.user?.userId;

    if (!userId) {
      socket.disconnect();
      return;
    }

    console.log(`[SOCKET] User connected: ${userId}`);

    
    activeUsers.set(userId, socket.id);

    
    import("../models/user/user.models").then(({ User }) => {
      User.findByIdAndUpdate(userId, { isOnline: true }).catch((err) =>
        console.error("Error setting user online:", err)
      );
    });

    
    socket.broadcast.emit("user_status_change", {
      userId,
      isOnline: true,
    });

    
    socket.join(userId);

    
    notificationService.getUnreadCount(userId).then((count) => {
      socket.emit("notification_count", { count });
    });

    
    
    

    
    socket.on("join_chat", async (data: { recipientId: string }) => {
      const { recipientId } = data;

      if (!recipientId) {
        socket.emit("error", { message: "Recipient ID required" });
        return;
      }

      
      const roomName = [userId, recipientId].sort().join("-");

      socket.join(roomName);
      console.log(`[SOCKET] User ${userId} joined chat room: ${roomName}`);

      
      try {
        const messages = await chatService.getChatHistory(userId, recipientId);
        socket.emit("chat_history", { messages, roomName });
      } catch (error) {
        console.error("[SOCKET] Error loading chat history:", error);
        socket.emit("error", { message: "Failed to load chat history" });
      }
    });

    
    socket.on(
      "send_message",
      async (data: { recipientId: string; message: string; property?: string; messageType?: string; metadata?: any }) => {
        const { recipientId, message, property, messageType, metadata } = data;

        if (!recipientId || !message?.trim()) {
          socket.emit("error", {
            message: "Recipient ID and message required",
          });
          return;
        }

        try {
          
          
          const savedMessage = await chatService.createMessage(userId, {
            recipientId,
            text: message.trim(),
            image: messageType === "image" ? (metadata?.image) : undefined,
          });

          
          const roomName = [userId, recipientId].sort().join("-");

          
          io.to(roomName).emit("receive_message", {
            message: savedMessage, 
            roomName,
          });

          
          const recipientSocketId = activeUsers.get(recipientId);
          if (recipientSocketId) {
            console.log(`[SOCKET] Notification to ${recipientId} suppressed (maintenance mode)`);
            
            
            await notificationService.createNotification({
              recipient: recipientId,
              type: "message",
              title: "New Message",
              message: `You have a new message`,
              data: {
                senderId: userId,
                
              },
            });

            
          }

          console.log(`[SOCKET] Message sent from ${userId} to ${recipientId}`);
        } catch (error) {
          console.error("[SOCKET] Error sending message:", error);
          socket.emit("error", { message: "Failed to send message" });
        }
      },
    );

    
    socket.on("mark_messages_read", async (data: { senderId: string }) => {
      const { senderId } = data;

      if (!senderId) {
        return;
      }

      try {
        await chatService.markMessagesAsRead(senderId, userId);

        
        io.to(senderId).emit("messages_read", {
          readBy: userId,
          senderId,
        });
      } catch (error) {
        console.error("[SOCKET] Error marking messages as read:", error);
      }
    });

    
    socket.on("typing_start", (data: { recipientId: string }) => {
      const { recipientId } = data;
      const roomName = [userId, recipientId].sort().join("-");

      socket.to(roomName).emit("user_typing", {
        userId,
        isTyping: true,
      });
    });

    socket.on("typing_stop", (data: { recipientId: string }) => {
      const { recipientId } = data;
      const roomName = [userId, recipientId].sort().join("-");

      socket.to(roomName).emit("user_typing", {
        userId,
        isTyping: false,
      });
    });

    
    
    

    
    socket.on("get_notifications", async () => {
      try {
        const result = await notificationService.getNotifications(
          userId,
          { limit: 20 },
        );
        socket.emit("notifications_list", { notifications: result.notifications });
      } catch (error) {
        console.error("[SOCKET] Error getting notifications:", error);
        socket.emit("error", { message: "Failed to get notifications" });
      }
    });

    
    socket.on(
      "mark_notification_read",
      async (data: { notificationId: string }) => {
        const { notificationId } = data;

        try {
          await notificationService.markAsRead(notificationId, userId);

          
          const count = await notificationService.getUnreadCount(userId);
          socket.emit("notification_count", { count });
        } catch (error) {
          console.error("[SOCKET] Error marking notification as read:", error);
        }
      },
    );

    
    socket.on("mark_all_notifications_read", async () => {
      try {
        await notificationService.markAllAsRead(userId);
        socket.emit("notification_count", { count: 0 });
      } catch (error) {
        console.error(
          "[SOCKET] Error marking all notifications as read:",
          error,
        );
      }
    });

    
    
    
    socket.on("disconnect", async () => {
      activeUsers.delete(userId);
      console.log(`[SOCKET] User disconnected: ${userId}`);

      try {
        
        await import("../models/user/user.models").then(({ User }) =>
          User.findByIdAndUpdate(userId, {
            isOnline: false,
            lastActive: new Date()
          })
        );

        
        io.emit("user_status_change", {
          userId,
          isOnline: false,
          lastActive: new Date()
        });
      } catch (error) {
        console.error("[SOCKET] Error updating user status:", error);
      }
    });
  });

  console.log("[SOCKET] Socket.io initialized ✅");
  return io;
};


export const getIO = (): Server => {
  if (!io) {
    throw new Error("Socket.io not initialized. Call initializeSocket first.");
  }
  return io;
};


export const isUserOnline = (userId: string): boolean => {
  return activeUsers.has(userId);
};


export const sendNotificationToUser = async (
  userId: string,
  notification: {
    type: NotificationType;
    title: string;
    message: string;
    data?: Record<string, unknown>;
  },
): Promise<void> => {
  try {
    
    await notificationService.createNotification({
      recipient: userId,
      ...notification,
    });
  } catch (error) {
    console.error("[SOCKET] Error sending notification:", error);
  }
};


export const broadcastToUsers = (
  userIds: string[],
  event: string,
  data: unknown,
): void => {
  if (!io) return;

  userIds.forEach((userId) => {
    if (activeUsers.has(userId)) {
      io.to(userId).emit(event, data);
    }
  });
};
