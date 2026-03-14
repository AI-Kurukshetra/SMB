"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import type { ApiResponse } from "@/types";

type NotificationItem = {
  id: string;
  message: string;
  type: "transaction" | "team" | "security";
  isRead: boolean;
  createdAt: string;
};

type NotificationPayload = {
  items: NotificationItem[];
  unreadCount: number;
};

function formatDateTime(value: string) {
  return new Date(value).toLocaleString("en-US", {
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    month: "short",
  });
}

function toneClass(type: NotificationItem["type"]) {
  switch (type) {
    case "team":
      return "bg-sky-100 text-sky-700";
    case "security":
      return "bg-amber-100 text-amber-700";
    default:
      return "bg-emerald-100 text-emerald-700";
  }
}

function typeLabel(type: NotificationItem["type"]) {
  switch (type) {
    case "team":
      return "Team";
    case "security":
      return "Security";
    default:
      return "Transaction";
  }
}

export function NotificationsBell() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const panelRef = useRef<HTMLDivElement | null>(null);

  const hasUnread = unreadCount > 0;
  const badgeCount = useMemo(
    () => (unreadCount > 99 ? "99+" : String(unreadCount)),
    [unreadCount]
  );

  async function loadNotifications() {
    const response = await fetch("/api/notifications", {
      credentials: "same-origin",
      method: "GET",
    });

    const result = (await response.json()) as ApiResponse<NotificationPayload>;
    if (!response.ok || !result.success || !result.data) {
      return;
    }

    setNotifications(result.data.items);
    setUnreadCount(result.data.unreadCount);
  }

  async function markAllRead() {
    const response = await fetch("/api/notifications", {
      credentials: "same-origin",
      method: "PATCH",
    });

    const result = (await response.json()) as ApiResponse<null>;
    if (!response.ok || !result.success) {
      return;
    }

    setUnreadCount(0);
    setNotifications((current) =>
      current.map((item) => ({
        ...item,
        isRead: true,
      }))
    );
  }

  useEffect(() => {
    void loadNotifications();
  }, []);

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (!panelRef.current) return;
      const target = event.target as Node;
      if (!panelRef.current.contains(target)) {
        setOpen(false);
      }
    }

    if (open) {
      window.addEventListener("mousedown", onPointerDown);
    }

    return () => {
      window.removeEventListener("mousedown", onPointerDown);
    };
  }, [open]);

  async function handleToggle() {
    const nextOpen = !open;
    setOpen(nextOpen);

    if (!nextOpen) {
      return;
    }

    setLoading(true);
    await loadNotifications();
    await markAllRead();
    setLoading(false);
  }

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        onClick={handleToggle}
        className="btn-ghost relative p-2"
        aria-label="Open notifications"
        aria-expanded={open}
      >
        <Bell className="h-4.5 w-4.5" />
        {hasUnread && (
          <span className="absolute -right-0.5 -top-0.5 inline-flex min-h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white">
            {badgeCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-[min(92vw,380px)] overflow-hidden rounded-[var(--radius-xl)] border border-[var(--border)] bg-white shadow-[var(--shadow-md)]">
          <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[var(--muted)]">
                Notifications
              </p>
              <p className="mt-0.5 text-sm font-medium text-[var(--ink)]">
                Recent activity
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--moss-faint)] px-2.5 py-1 text-[11px] font-semibold text-[var(--moss-deep)]">
              <CheckCheck className="h-3.5 w-3.5" />
              All read
            </span>
          </div>

          <div className="max-h-96 overflow-y-auto">
            {loading ? (
              <div className="space-y-3 px-4 py-4">
                <div className="h-10 animate-pulse rounded bg-slate-100" />
                <div className="h-10 animate-pulse rounded bg-slate-100" />
                <div className="h-10 animate-pulse rounded bg-slate-100" />
              </div>
            ) : notifications.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-[var(--muted)]">
                No notifications yet.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--border)]">
                {notifications.map((item) => (
                  <li key={item.id} className="px-4 py-3">
                    <div className="flex items-start justify-between gap-3">
                      <span
                        className={`inline-flex shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide ${toneClass(
                          item.type
                        )}`}
                      >
                        {typeLabel(item.type)}
                      </span>
                      <span className="text-[11px] text-[var(--muted)]">
                        {formatDateTime(item.createdAt)}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-[var(--ink)]">{item.message}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

