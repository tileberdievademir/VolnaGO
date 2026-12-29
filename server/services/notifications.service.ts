import { and, desc, eq, sql } from 'drizzle-orm';
import { getDb, schema } from '../db';
import type { NotificationDTO } from '../../shared/types';

export async function createNotification(params: {
  userId: string;
  type: string;
  title: string;
  body: string;
  link?: string | null;
}): Promise<void> {
  const db = await getDb();
  await db.insert(schema.notifications).values({
    userId: params.userId,
    type: params.type,
    title: params.title,
    body: params.body,
    link: params.link ?? null,
    isRead: false,
  });
}

export async function getUserNotifications(userId: string): Promise<NotificationDTO[]> {
  const db = await getDb();
  const rows = await db
    .select()
    .from(schema.notifications)
    .where(eq(schema.notifications.userId, userId))
    .orderBy(desc(schema.notifications.createdAt))
    .limit(100);

  return rows.map((r) => ({
    id: r.id,
    type: r.type,
    title: r.title,
    body: r.body,
    link: r.link,
    isRead: r.isRead,
    createdAt: r.createdAt.toISOString(),
  }));
}

export async function getUnreadCount(userId: string): Promise<number> {
  const db = await getDb();
  const rows = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(schema.notifications)
    .where(and(eq(schema.notifications.userId, userId), eq(schema.notifications.isRead, false)));
  return rows[0]?.count ?? 0;
}

export async function markNotificationRead(userId: string, notificationId: string): Promise<void> {
  const db = await getDb();
  await db
    .update(schema.notifications)
    .set({ isRead: true })
    .where(and(eq(schema.notifications.id, notificationId), eq(schema.notifications.userId, userId)));
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
  const db = await getDb();
  await db
    .update(schema.notifications)
    .set({ isRead: true })
    .where(and(eq(schema.notifications.userId, userId), eq(schema.notifications.isRead, false)));
}
