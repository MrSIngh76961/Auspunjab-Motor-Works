"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { getBrowserSupabase } from "@/lib/supabase/browser";
import { notificationChannelName } from "@/lib/notifications/channel";
import { markAllNotificationsRead, markNotificationRead } from "@/app/actions/notifications";
import type { NotificationRecord } from "@/lib/notifications/dal";

type NotificationsContextValue = {
  notifications: NotificationRecord[];
  unreadCount: number;
  markRead: (id: string) => void;
  markAllRead: () => void;
};

const NotificationsContext = createContext<NotificationsContextValue | null>(null);

export function useNotifications() {
  const ctx = useContext(NotificationsContext);
  if (!ctx) throw new Error("useNotifications must be used within NotificationsProvider");
  return ctx;
}

export function NotificationsProvider({
  userId,
  initialNotifications,
  children
}: {
  userId: string;
  initialNotifications: NotificationRecord[];
  children: ReactNode;
}) {
  const [notifications, setNotifications] = useState(initialNotifications);

  useEffect(() => {
    const supabase = getBrowserSupabase();
    const channel = supabase
      .channel(notificationChannelName(userId))
      .on("broadcast", { event: "new" }, ({ payload }) => {
        setNotifications((prev) => [payload as NotificationRecord, ...prev]);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId]);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  function markRead(id: string) {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    markNotificationRead(id);
  }

  function markAllRead() {
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    markAllNotificationsRead();
  }

  return (
    <NotificationsContext.Provider value={{ notifications, unreadCount, markRead, markAllRead }}>{children}</NotificationsContext.Provider>
  );
}
