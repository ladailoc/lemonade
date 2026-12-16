"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import {
  ApiError,
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/lib/api-client";
import { formatViDateTime } from "@/lib/formatters";
import type { NotificationListResponse } from "@/types/api";
import { AccountShell } from "@/components/account/AccountShell";
import { ColdStartNotice, StatusBanner } from "@/components/ui/StatusBanner";

export function AccountNotificationsClient() {
  const { user, isLoading: authLoading } = useAuth();
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<NotificationListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSlow, setIsSlow] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadList = useCallback(async () => {
    if (authLoading || !user) return;
    setLoading(true);
    setError(null);
    setIsSlow(false);
    try {
      const res = await fetchNotifications({ unreadOnly, page, pageSize: 15 });
      setData(res);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Không thể tải danh sách thông báo lúc này."
      );
    } finally {
      setLoading(false);
      setIsSlow(false);
    }
  }, [authLoading, user, unreadOnly, page]);

  useEffect(() => {
    loadList();
  }, [loadList]);

  const handleMarkRead = async (id: string) => {
    try {
      await markNotificationRead(id);
      await loadList();
    } catch {
      // Ignore gracefully
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsRead();
      await loadList();
    } catch {
      // Ignore gracefully
    }
  };

  return (
    <AccountShell
      title="Trung tâm thông báo"
      subtitle="Theo dõi cập nhật đơn hàng, thanh toán Sandbox, ưu đãi và phản hồi hỗ trợ."
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setUnreadOnly(false);
                setPage(1);
              }}
              className={`min-h-[44px] px-4 rounded-full border text-xs sm:text-sm font-semibold cursor-pointer ${
                !unreadOnly
                  ? "bg-[#362720] text-[#FFF8EF] border-[#362720]"
                  : "bg-[#FFFFFF] text-[#362720] border-[#E8D9C8]"
              }`}
            >
              Tất cả
            </button>
            <button
              type="button"
              onClick={() => {
                setUnreadOnly(true);
                setPage(1);
              }}
              className={`min-h-[44px] px-4 rounded-full border text-xs sm:text-sm font-semibold cursor-pointer ${
                unreadOnly
                  ? "bg-[#362720] text-[#FFF8EF] border-[#362720]"
                  : "bg-[#FFFFFF] text-[#362720] border-[#E8D9C8]"
              }`}
            >
              Chưa đọc ({data?.unreadCount ?? 0})
            </button>
          </div>

          {(data?.unreadCount ?? 0) > 0 ? (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="min-h-[44px] px-4 rounded-lg border border-[#362720] text-[#362720] hover:bg-[#FAF1E4] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCheck className="w-4 h-4" aria-hidden="true" />
              <span>Đánh dấu tất cả đã đọc</span>
            </button>
          ) : null}
        </div>

        <ColdStartNotice visible={isSlow} />
        {error ? <StatusBanner tone="error" message={error} onRetry={loadList} /> : null}

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-24 rounded-2xl bg-[#F3E6D6] animate-pulse" />
            ))}
          </div>
        ) : !data || data.items.length === 0 ? (
          <div className="rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] p-10 text-center space-y-2">
            <Bell className="w-8 h-8 text-[#9A5138] mx-auto" strokeWidth={1.5} aria-hidden="true" />
            <h2 className="font-display text-2xl font-semibold text-[#362720]">
              {unreadOnly ? "Không có thông báo chưa đọc" : "Bạn chưa có thông báo nào"}
            </h2>
            <p className="text-sm text-[#5F4B41]">
              Thông báo mới về đơn hàng, ưu đãi và hỗ trợ sẽ hiển thị tại đây.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {data.items.map((item) => (
              <article
                key={item.id}
                className={`rounded-2xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  !item.isRead
                    ? "bg-[#FDF3DF]/55 border-[#C98064]"
                    : "bg-[#FFFFFF] border-[#E8D9C8]"
                }`}
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-[#FAF1E4] border border-[#D8C3AE] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#9A5138]">
                      {item.type}
                    </span>
                    {!item.isRead ? (
                      <span className="rounded-full bg-[#C98064] text-[#FFF8EF] px-2 py-0.5 text-[10px] font-semibold">
                        Mới
                      </span>
                    ) : null}
                  </div>
                  <h3 className="font-semibold text-sm sm:text-base text-[#362720]">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#5F4B41]">{item.message}</p>
                  <p className="text-xs text-[#9A5138] tabular-nums">
                    {formatViDateTime(item.createdAt)}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 shrink-0">
                  {!item.isRead ? (
                    <button
                      type="button"
                      onClick={() => handleMarkRead(item.id)}
                      className="min-h-[40px] px-3.5 rounded-lg border border-[#D8C3AE] bg-[#FFFFFF] text-xs font-semibold text-[#362720] hover:bg-[#FAF1E4] cursor-pointer"
                    >
                      Đánh dấu đã đọc
                    </button>
                  ) : null}
                  {item.actionUrl && item.actionUrl.startsWith("/") ? (
                    <Link
                      href={item.actionUrl}
                      onClick={() => {
                        if (!item.isRead) handleMarkRead(item.id);
                      }}
                      className="min-h-[40px] px-4 rounded-lg bg-[#362720] text-[#FFF8EF] text-xs font-semibold inline-flex items-center justify-center"
                    >
                      Xem chi tiết
                    </Link>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </AccountShell>
  );
}
