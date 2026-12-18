import { getPool } from "@/lib/db";
import type { NotificationRow } from "@/types/database";

function serializeNotification(row: NotificationRow): NotificationRow {
  return {
    ...row,
    created_at: new Date(row.created_at).toISOString(),
  };
}

export async function listNotificationsForUser(userId: string): Promise<{
  notifications: NotificationRow[];
  unreadCount: number;
}> {
  const pool = getPool();
  const [rowsResult, countResult] = await Promise.all([
    pool.query<NotificationRow>(
      `select id, user_id, request_id, message, type, reviewer_name, review_description, is_read, created_at
       from notifications
       where user_id = $1
       order by created_at desc
       limit 25`,
      [userId],
    ),
    pool.query<{ unread_count: string }>(
      `select count(*) as unread_count
       from notifications
       where user_id = $1 and is_read = false`,
      [userId],
    ),
  ]);

  return {
    notifications: rowsResult.rows.map(serializeNotification),
    unreadCount: Number(countResult.rows[0]?.unread_count ?? 0),
  };
}

export async function markNotificationAsRead(
  userId: string,
  notificationId: string,
): Promise<NotificationRow | null> {
  const pool = getPool();
  // Scope update by both notification ID and user_id so users can only mark their own.
  const result = await pool.query<NotificationRow>(
    `update notifications
     set is_read = true
     where id = $1 and user_id = $2
     returning id, user_id, request_id, message, type, reviewer_name, review_description, is_read, created_at`,
    [notificationId, userId],
  );

  const row = result.rows[0];
  return row ? serializeNotification(row) : null;
}
