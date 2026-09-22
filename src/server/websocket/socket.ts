import { Server as SocketIOServer } from 'socket.io';
import { Server as HTTPServer } from 'http';

export type NotificationType = 'message' | 'review' | 'booking' | 'admin_alert' | 'wishlist' | 'system';

export interface NotificationPayload {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  relatedId?: string;
  relatedType?: string;
  data?: Record<string, any>;
  createdAt: Date;
  readAt?: Date;
}

interface SocketUser {
  userId: string;
  sessionId: string;
}

let io: SocketIOServer | null = null;
const activeUsers = new Map<string, Set<string>>();

export function initializeSocket(server: HTTPServer) {
  io = new SocketIOServer(server, {
    cors: {
      origin: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
      credentials: true,
    },
    transports: ['websocket', 'polling'],
  });

  io.use(async (socket, next) => {
    try {
      const userId = socket.handshake.auth.userId as string;
      if (!userId) {
        return next(new Error('User ID required'));
      }
      (socket as any).user = { userId, sessionId: socket.id };
      next();
    } catch (error) {
      next(error as Error);
    }
  });

  io.on('connection', (socket) => {
    const user = (socket as any).user as SocketUser;
    console.log(`User connected: ${user.userId}`);

    if (!activeUsers.has(user.userId)) {
      activeUsers.set(user.userId, new Set());
    }
    activeUsers.get(user.userId)!.add(socket.id);

    io!.emit('user:online', { userId: user.userId });
    socket.join(`user:${user.userId}`);

    socket.on('notification:read', (data: { notificationId: string }) => {
      console.log(`Notification ${data.notificationId} marked as read`);
    });

    socket.on('disconnect', () => {
      const userSockets = activeUsers.get(user.userId);
      if (userSockets) {
        userSockets.delete(socket.id);
        if (userSockets.size === 0) {
          activeUsers.delete(user.userId);
          io!.emit('user:offline', { userId: user.userId });
        }
      }
      console.log(`User disconnected: ${user.userId}`);
    });
  });

  return io;
}

export function getSocketInstance(): SocketIOServer {
  if (!io) {
    throw new Error('Socket.io not initialized');
  }
  return io;
}

export function sendNotificationToUser(userId: string, notification: NotificationPayload) {
  if (!io) return;
  io.to(`user:${userId}`).emit('notification:new', notification);
}

export function sendMessageNotification(recipientId: string, senderId: string, message: string) {
  if (!io) return;
  const notification: NotificationPayload = {
    id: `msg_${Date.now()}`,
    userId: recipientId,
    type: 'message',
    title: 'New message',
    message,
    relatedType: 'message',
    relatedId: senderId,
    createdAt: new Date(),
  };
  sendNotificationToUser(recipientId, notification);
}

export function sendReviewNotification(businessOwnerId: string, businessName: string, reviewerName: string) {
  if (!io) return;
  const notification: NotificationPayload = {
    id: `review_${Date.now()}`,
    userId: businessOwnerId,
    type: 'review',
    title: 'New review',
    message: `${reviewerName} reviewed: ${businessName}`,
    relatedType: 'business',
    createdAt: new Date(),
  };
  sendNotificationToUser(businessOwnerId, notification);
}

export function isUserOnline(userId: string): boolean {
  return activeUsers.has(userId) && activeUsers.get(userId)!.size > 0;
}

export function getOnlineUsers(): string[] {
  return Array.from(activeUsers.keys());
}
