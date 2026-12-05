import { WebSocketServer } from 'ws';
import type { Server as HTTPServer } from 'http';
import { db } from '@/server/db';
import { notifications } from '@/server/db/schema/notifications';
import { eq } from 'drizzle-orm';

const clients = new Map<string, any>();

export function initializeNotificationSocket(httpServer: HTTPServer) {
  const wss = new WebSocketServer({ server: httpServer, path: '/api/ws/notifications' });

  wss.on('connection', (ws, req) => {
    const userId = req.url?.split('userId=')[1];
    if (!userId) {
      ws.close();
      return;
    }

    clients.set(userId, ws);
    console.log(`Notification socket connected: ${userId}`);

    ws.on('message', async (data) => {
      const msg = JSON.parse(data.toString());
      if (msg.action === 'getUnread') {
        const unread = await db
          .select()
          .from(notifications)
          .where(eq(notifications.userId, userId));
        ws.send(JSON.stringify({ type: 'unread', data: unread }));
      }
    });

    ws.on('close', () => {
      clients.delete(userId);
      console.log(`Notification socket disconnected: ${userId}`);
    });
  });

  return { wss, clients };
}

export async function sendNotification(
  userId: string,
  title: string,
  message: string,
  type: string,
  link?: string
) {
  await db.insert(notifications).values({
    userId,
    title,
    message,
    type,
    link,
  });

  const ws = clients.get(userId);
  if (ws?.readyState === 1) {
    ws.send(JSON.stringify({ type: 'newNotif', data: { title, message, type, link } }));
  }
}
