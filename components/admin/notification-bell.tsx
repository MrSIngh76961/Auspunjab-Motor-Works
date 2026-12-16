"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Bell, Check } from "lucide-react";
import { useNotifications } from "@/components/providers/notifications-context";
import { useCurrentUser } from "@/components/providers/current-user-context";
import { hasSectionAccess } from "@/lib/auth/admin-permissions";

function timeAgo(iso: string) {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return new Date(iso).toLocaleDateString("en-AU", { day: "numeric", month: "short" });
}

export function NotificationBell() {
  const { notifications, unreadCount, markRead, markAllRead } = useNotifications();
  const currentUser = useCurrentUser();
  const canSeeAppointments = hasSectionAccess(currentUser?.adminRole, currentUser?.permissions, "appointments");
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, right: 0 });
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  function toggleOpen() {
    if (!open && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      setPos({ top: rect.bottom + 8, right: window.innerWidth - rect.right });
    }
    setOpen((v) => !v);
  }

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        onClick={toggleOpen}
        aria-label="Notifications"
        className="relative rounded-xl border border-white/15 bg-white/[0.08] p-3 text-white/80 hover:text-white"
      >
        <Bell size={19} />
        {unreadCount > 0 && <span className="absolute top-2 right-2 h-1.5 w-1.5 rounded-full bg-[#ff7000]" />}
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <>
            <button aria-label="Close notifications" onClick={() => setOpen(false)} className="fixed inset-0 z-[9998] cursor-default" />
            <div
              style={{ top: pos.top, right: pos.right }}
              className="fixed z-[9999] w-80 overflow-hidden rounded-2xl border border-[#e0e9e0] bg-white text-[#17342b] shadow-[0_24px_60px_rgba(0,0,0,0.24)] sm:w-96"
            >
              <div className="flex items-center justify-between border-b border-[#e4ebe5] px-4 py-3">
                <p className="text-sm font-bold">Notifications</p>
                {unreadCount > 0 && (
                  <button onClick={markAllRead} className="flex items-center gap-1 text-xs font-bold text-[#ff7000]">
                    <Check size={13} /> Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-96 overflow-y-auto">
                {notifications.length === 0 ? (
                  <p className="px-4 py-8 text-center text-sm text-[#65756c]">No notifications yet.</p>
                ) : (
                  notifications.slice(0, 15).map((n) => (
                    <button
                      key={n.id}
                      onClick={() => {
                        if (!n.is_read) markRead(n.id);
                      }}
                      className={`block w-full border-b border-[#f0f4f0] px-4 py-3 text-left text-sm last:border-0 hover:bg-[#f8faf6] ${!n.is_read ? "bg-[#fffaf0]" : ""}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-bold">{n.title}</p>
                        {!n.is_read && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#ff7000]" />}
                      </div>
                      <p className="mt-1 text-xs leading-5 text-[#65756c]">{n.message}</p>
                      <p className="mt-1 text-[11px] font-semibold text-[#8a968f]">
                        {n.category} &middot; {timeAgo(n.created_at)}
                      </p>
                    </button>
                  ))
                )}
              </div>
              {canSeeAppointments && (
                <Link
                  href="/admin/appointments"
                  onClick={() => setOpen(false)}
                  className="block border-t border-[#e4ebe5] px-4 py-3 text-center text-xs font-bold text-[#ff7000] hover:bg-[#f8faf6]"
                >
                  Go to Appointments
                </Link>
              )}
            </div>
          </>,
          document.body
        )}
    </div>
  );
}
