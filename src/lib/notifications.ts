import { eq } from "drizzle-orm";
import type { db as Db } from "@/server/db";
import { notifications, members } from "@/server/db/schema";
import type { NOTIFICATION_TYPE_VALUES } from "@/server/db/schema/enums";
import { notificationDeliveryQueue } from "@/server/jobs/queue";
import { sendPushToMember, isPushConfigured } from "@/lib/push-notifications";

export type NotificationType = (typeof NOTIFICATION_TYPE_VALUES)[number];

export async function sendNotification(
  db: typeof Db,
  userId: string,
  title: string,
  message: string,
  type: NotificationType,
  link?: string
) {
  try {
    const [notification] = await db
      .insert(notifications)
      .values({
        userId,
        title,
        message,
        type,
        link,
        read: false,
      })
      .returning();

    if (!notification) throw new Error("Failed to create notification");

    if (isPushConfigured()) {
      await notificationDeliveryQueue.add("deliver", {
        notificationId: notification.id,
        userId,
        title,
        message,
      });
    }

    return notification;
  } catch (error) {
    console.error("Error sending notification:", error);
    throw error;
  }
}

export async function notifyMember(
  db: typeof Db,
  memberId: string,
  type: NotificationType,
  data: Record<string, unknown>
) {
  try {
    const [member] = await db
      .select({ userId: members.userId })
      .from(members)
      .where(eq(members.id, memberId))
      .limit(1);

    if (!member?.userId) return;

    const title = generateTitle(type);
    const message = generateMessage(type, data);

    await sendNotification(db, member.userId, title, message, type);
  } catch (error) {
    console.error("Error notifying member:", error);
  }
}

function generateTitle(type: NotificationType): string {
  const titles: Record<NotificationType, string> = {
    endorsement: "Skill Endorsed",
    profile_view: "Profile Viewed",
    recommendation: "New Recommendation",
    message: "New Message",
    job_match: "Job Match",
    event: "Event Update",
    achievement: "Achievement Unlocked",
    review: "New Review",
  };
  return titles[type] || "Notification";
}

function generateMessage(type: NotificationType, data: Record<string, unknown>): string {
  const messages: Record<NotificationType, string> = {
    endorsement: "Someone endorsed your skills",
    profile_view: "Someone viewed your profile",
    recommendation: "You have a new recommendation",
    message: "You have a new message",
    job_match: "A job matched your profile",
    event: "There's an event update",
    achievement: "You earned a new achievement",
    review: "You have a new review",
  };
  return messages[type] || JSON.stringify(data);
}

export interface SendNotificationInput {
  notificationId: string;
  userId: string;
  title: string;
  message: string;
}

export async function deliverQueuedNotification(
  db: typeof Db,
  input: SendNotificationInput
): Promise<void> {
  try {
    if (isPushConfigured()) {
      await sendPushToMember(input.userId, {
        title: input.title,
        body: input.message,
      });
    }
  } catch (error) {
    console.error("Error delivering notification:", error);
  }
}
