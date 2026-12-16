"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import {
  fetchNotifications,
  fetchUnreadNotificationCount,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/lib/api-client";
import { formatViDateTime } from "@/lib/formatters";
import type { NotificationItem } from "@/types/api";

export function NotificationBell() {
  const router = useRouter();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const pollUnread = useCallback(async () => {
    if (!user) return;
    if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
    try {
      const res = await fetchUnreadNotificationCount();
      setUnreadCount(res.unreadCount);
    } catch {
      // Non-blocking background count
    }
  }, [user]);

  const loadPreview = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await fetchNotifications({ page: 1, pageSize: 5 });
      setItems(res.items ?? []);
      setUnreadCount(res.unreadCount ?? 0);
    } catch {
      // Keep UI graceful
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user) {
      setUnreadCount(0);
      setItems([]);
      setOpen(false);
      return;
    }
    pollUnread();
    const timer = window.setInterval(pollUnread, 45_000);
    const onVisibility = () => {
      if (document.visibilityState === "visible") pollUnread();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [user, pollUnread]);

  useEffect(() => {
    if (!open) return;
    loadPreview();
    const onOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    window.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      window.removeEventListener("keydown", onEsc);
    };
  }, [open, loadPreview]);

  if (!user) return null;

  const handleClickItem = async (item: NotificationItem) => {
    if (!item.isRead) {
      try {
        const res = await markNotificationRead(item.id);
        setUnreadCount(res.unreadCount);
        setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n)));
      } catch {
        // Ignore gracefully
      }
    }
    setOpen(false);
    if (item.actionUrl && item.actionUrl.startsWith("/")) {
      router.push(item.actionUrl);
    }
  };

  const handleMarkAll = async () => {
    try {
      await markAllNotificationsRead();
      setUnreadCount(0);
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch {
      // Ignore gracefully
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={`Thông báo tài khoản, ${unreadCount} chưa đọc`}
        aria-expanded={open}
        className="relative min-w-[44px] h-11 px-2 rounded-lg flex items-center justify-center gap-1 hover:bg-[#FAF1E4] transition-colors cursor-pointer"
      >
        <Bell className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
        {unreadCount > 0 ? (
          <span
            aria-live="polite"
            className="inline-flex items-center justify-center min-w-[20px] h-[20px] px-1 rounded-full bg-[#C98064] text-[#FFF8EF] text-[11px] font-bold tabular-nums"
          >
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        ) : null}
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label="Thông báo gần đây"
          className="absolute right-0 mt-2 w-[min(92vw,360px)] rounded-2xl bg-[#FFF8EF] border border-[#E8D9C8] shadow-[0_12px_30px_rgba(54,39,32,0.14)] overflow-hidden z-50"
        >
          <div className="px-4 py-3 border-b border-[#E8D9C8] bg-[#FFFFFF] flex items-center justify-between gap-2">
            <p className="font-display text-lg font-bold text-[#362720]">Thông báo</p>
            {unreadCount > 0 ? (
              <button
                type="button"
                onClick={handleMarkAll}
                className="text-xs font-semibold text-[#9A5138] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Đọc tất cả</span>
              </button>
            ) : null}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-[#E8D9C8]">
            {loading ? (
              <div className="p-4 space-y-2">
                <div className="h-14 rounded-lg bg-[#F3E6D6] animate-pulse" />
                <div className="h-14 rounded-lg bg-[#F3E6D6] animate-pulse" />
              </div>
            ) : items.length === 0 ? (
              <p className="p-6 text-center text-xs sm:text-sm text-[#5F4B41]">
                Bạn chưa có thông báo nào.
              </p>
            ) : (
              items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleClickItem(item)}
                  className={`w-full text-left px-4 py-3 hover:bg-[#FAF1E4] transition-colors cursor-pointer ${
                    !item.isRead ? "bg-[#FDF3DF]/65" : "bg-[#FFFFFF]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs sm:text-sm font-semibold text-[#362720] line-clamp-1">
                      {item.title}
                    </p>
                    {!item.isRead ? (
                      <span className="w-2 h-2 rounded-full bg-[#C98064] shrink-0 mt-1.5" />
                    ) : null}
                  </div>
                  <p className="text-xs text-[#5F4B41] line-clamp-2 mt-0.5">{item.message}</p>
                  <p className="text-[11px] text-[#9A5138] mt-1 tabular-nums">
                    {formatViDateTime(item.createdAt)}
                  </p>
                </button>
              ))
            )}
          </div>

          <div className="px-4 py-2.5 border-t border-[#E8D9C8] bg-[#FFFFFF] text-center">
            <Link
              href="/account/notifications"
              onClick={() => setOpen(false)}
              className="text-xs font-semibold text-[#362720] hover:text-[#9A5138]"
            >
              Xem tất cả thông báo →
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}
