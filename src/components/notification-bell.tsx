"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { NotificationRow } from "@/types/database";

interface NotificationBellProps {
  initialNotifications: NotificationRow[];
  initialUnreadCount: number;
}

export function NotificationBell({
  initialNotifications,
  initialUnreadCount,
}: NotificationBellProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState(initialNotifications);
  const [unreadCount, setUnreadCount] = useState(initialUnreadCount);

  async function handleOpenNotification(item: NotificationRow) {
    if (!item.is_read) {
      const response = await fetch(`/api/notifications/${item.id}/read`, {
        method: "PATCH",
      });
      if (response.ok) {
        setNotifications((prev) =>
          prev.map((n) => (n.id === item.id ? { ...n, is_read: true } : n)),
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
    }

    setOpen(false);
    router.push(`/requests/${item.request_id}`);
    router.refresh();
  }

  async function handleMarkReadOnly(id: string) {
    const response = await fetch(`/api/notifications/${id}/read`, {
      method: "PATCH",
    });
    if (response.ok) {
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)),
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
      router.refresh();
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="relative rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
      >
        Notifications
        {unreadCount > 0 && (
          <span className="ml-1.5 inline-flex items-center justify-center rounded-full bg-slate-900 px-1.5 py-0.5 text-[10px] font-bold text-white">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <p className="text-sm font-semibold text-slate-900">
              Notifications
            </p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-xs text-slate-500 hover:text-slate-800"
            >
              Close
            </button>
          </div>

          {notifications.length === 0 ? (
            <p className="py-4 text-center text-xs text-slate-500">
              No notifications yet.
            </p>
          ) : (
            <ul className="mt-2 max-h-80 space-y-2 overflow-y-auto">
              {notifications.map((item) => (
                <li
                  key={item.id}
                  className={`rounded-lg border p-2.5 text-xs ${
                    item.is_read
                      ? "border-slate-100 bg-white"
                      : "border-slate-200 bg-slate-50"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleOpenNotification(item)}
                    className="w-full text-left"
                  >
                    <p className="font-medium text-slate-900">{item.message}</p>
                    <p className="mt-1 text-slate-600">
                      Reviewer: {item.reviewer_name} ({item.type})
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-slate-500">
                      {item.review_description}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-400">
                      {new Date(item.created_at).toLocaleString()}
                    </p>
                  </button>
                  {!item.is_read && (
                    <button
                      type="button"
                      onClick={() => handleMarkReadOnly(item.id)}
                      className="mt-1.5 text-[11px] font-medium text-slate-700 underline hover:text-slate-900"
                    >
                      Mark as read
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
