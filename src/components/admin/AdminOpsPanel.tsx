"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Star } from "lucide-react";
import {
  ApiError,
  fetchAdminAuditLogs,
  fetchAdminContacts,
  fetchAdminCustomers,
  fetchAdminReviews,
  toggleAdminCustomerActive,
  toggleAdminReviewVisibility,
  updateAdminContactStatus,
} from "@/lib/api-client";
import { formatViDateTime } from "@/lib/formatters";
import type {
  AdminAuditLogRow,
  AdminContactRow,
  AdminCustomerRow,
  AdminReviewRow,
} from "@/types/api";
import { StatusBanner } from "@/components/ui/StatusBanner";

export function AdminReviewsPanel() {
  const [reviews, setReviews] = useState<AdminReviewRow[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetchAdminReviews();
    setReviews(res.items ?? []);
  }, []);

  useEffect(() => {
    load().catch(() => {});
  }, [load]);

  return (
    <div className="space-y-4">
      <h2 className="font-display text-2xl font-bold text-[#362720]">Kiểm duyệt đánh giá</h2>
      {msg ? <StatusBanner tone="error" message={msg} /> : null}
      <div className="space-y-3">
        {reviews.length === 0 ? (
          <p className="text-sm text-[#5F4B41] py-6">Chưa có đánh giá nào từ khách hàng.</p>
        ) : (
          reviews.map((r) => (
            <div
              key={r.id}
              className="rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-0.5 text-xs font-bold text-[#9A5138]">
                    <Star className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                    {r.rating}/5
                  </span>
                  <span className="text-sm font-semibold text-[#362720]">{r.productName}</span>
                </div>
                <p className="text-sm text-[#5F4B41]">{r.comment}</p>
                <p className="text-xs text-[#9A5138]">
                  {r.authorName} ({r.authorEmail}) • {formatViDateTime(r.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await toggleAdminReviewVisibility(r.id, !r.isVisible);
                    await load();
                  } catch (err) {
                    setMsg(err instanceof ApiError ? err.message : "Lỗi cập nhật hiển thị.");
                  }
                }}
                className={`min-h-[38px] px-4 rounded-full text-xs font-semibold cursor-pointer shrink-0 ${
                  r.isVisible
                    ? "bg-[#EAF5EE] text-[#1E6B47] border border-[#A9D7BF]"
                    : "bg-[#FCECEC] text-[#A62B2B] border border-[#E8ACAC]"
                }`}
              >
                {r.isVisible ? "Đang hiện" : "Đang ẩn"}
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function AdminCustomersPanel() {
  const [users, setUsers] = useState<AdminCustomerRow[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetchAdminCustomers();
    setUsers(res.items ?? []);
  }, []);

  useEffect(() => {
    load().catch(() => {});
  }, [load]);

  return (
    <div className="space-y-4">
      <h2 className="font-display text-2xl font-bold text-[#362720]">Quản lý tài khoản</h2>
      {msg ? <StatusBanner tone="error" message={msg} /> : null}
      <div className="rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] overflow-x-auto">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="bg-[#FAF1E4] border-b border-[#E8D9C8] text-[#5F4B41]">
            <tr>
              <th className="px-4 py-3 font-semibold">Họ tên / Email</th>
              <th className="px-4 py-3 font-semibold">Vai trò</th>
              <th className="px-4 py-3 font-semibold text-right">Đơn hàng</th>
              <th className="px-4 py-3 font-semibold text-right">Trạng thái</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8D9C8]">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-3">
                  <p className="font-semibold text-[#362720]">{u.fullName}</p>
                  <p className="text-xs text-[#5F4B41]">{u.email}</p>
                </td>
                <td className="px-4 py-3 text-xs font-semibold">{u.role}</td>
                <td className="px-4 py-3 text-right tabular-nums">{u.orderCount}</td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={async () => {
                      setMsg(null);
                      try {
                        await toggleAdminCustomerActive(u.id, !u.isActive);
                        await load();
                      } catch (err) {
                        setMsg(
                          err instanceof ApiError ? err.message : "Không thay đổi được trạng thái."
                        );
                      }
                    }}
                    className={`min-h-[34px] px-3 rounded-full text-xs font-semibold cursor-pointer ${
                      u.isActive
                        ? "bg-[#EAF5EE] text-[#1E6B47] border border-[#A9D7BF]"
                        : "bg-[#FCECEC] text-[#A62B2B] border border-[#E8ACAC]"
                    }`}
                  >
                    {u.isActive ? "Hoạt động" : "Đã khóa"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminContactsAndAuditPanel() {
  const [contacts, setContacts] = useState<AdminContactRow[]>([]);
  const [logs, setLogs] = useState<AdminAuditLogRow[]>([]);

  const load = useCallback(async () => {
    const [cRes, lRes] = await Promise.all([fetchAdminContacts(), fetchAdminAuditLogs()]);
    setContacts(cRes.items ?? []);
    setLogs(lRes.items ?? []);
  }, []);

  useEffect(() => {
    load().catch(() => {});
  }, [load]);

  return (
    <div className="space-y-8">
      <div className="space-y-4">
        <h2 className="font-display text-2xl font-bold text-[#362720]">Hộp thư liên hệ</h2>
        <div className="space-y-3">
          {contacts.length === 0 ? (
            <p className="text-sm text-[#5F4B41]">Chưa có tin nhắn liên hệ nào.</p>
          ) : (
            contacts.map((c) => (
              <div
                key={c.id}
                className="rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[#362720]">
                    {c.subject} — <span className="text-[#9A5138]">{c.status}</span>
                  </p>
                  <p className="text-xs text-[#5F4B41]">{c.message}</p>
                  <p className="text-[11px] text-[#5F4B41]">
                    {c.fullName} ({c.contactInfo}) • {formatViDateTime(c.createdAt)}
                  </p>
                </div>
                <div className="flex gap-2 shrink-0">
                  {c.status === "NEW" ? (
                    <button
                      type="button"
                      onClick={async () => {
                        await updateAdminContactStatus(c.id, "READ");
                        await load();
                      }}
                      className="min-h-[36px] px-3 rounded-lg border border-[#362720] text-xs font-semibold cursor-pointer"
                    >
                      Đã đọc
                    </button>
                  ) : null}
                  {c.status !== "PROCESSED" ? (
                    <button
                      type="button"
                      onClick={async () => {
                        await updateAdminContactStatus(c.id, "PROCESSED");
                        await load();
                      }}
                      className="min-h-[36px] px-3 rounded-lg bg-[#362720] text-[#FFF8EF] text-xs font-semibold cursor-pointer"
                    >
                      Hoàn tất xử lý
                    </button>
                  ) : null}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="font-display text-2xl font-bold text-[#362720]">
          Nhật ký thao tác Quản trị (Audit Log)
        </h2>
        <div className="rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF1E4] border-b border-[#E8D9C8] text-[#5F4B41]">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Thời gian</th>
                <th className="px-4 py-2.5 font-semibold">Admin</th>
                <th className="px-4 py-2.5 font-semibold">Hành động</th>
                <th className="px-4 py-2.5 font-semibold">Đối tượng</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8D9C8]">
              {logs.slice(0, 25).map((l) => (
                <tr key={l.id}>
                  <td className="px-4 py-2 tabular-nums">{formatViDateTime(l.createdAt)}</td>
                  <td className="px-4 py-2">{l.adminEmail}</td>
                  <td className="px-4 py-2 font-semibold">{l.action}</td>
                  <td className="px-4 py-2 font-mono">{l.entityType}#{l.entityId.slice(0, 12)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
