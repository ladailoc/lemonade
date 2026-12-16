"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, Package, RefreshCw } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { ApiError, fetchAccountOrders } from "@/lib/api-client";
import { formatViDateTime, formatVnd } from "@/lib/formatters";
import type { AccountOrderListResponse, OrderStatus } from "@/types/api";
import { AccountShell } from "@/components/account/AccountShell";
import {
  OrderStatusBadge,
  PAYMENT_METHOD_LABEL,
  PaymentStatusBadge,
} from "@/components/checkout/OrderStatusBadges";
import { ReorderModal } from "@/components/checkout/ReorderModal";
import { ColdStartNotice, StatusBanner } from "@/components/ui/StatusBanner";

const STATUS_TABS: Array<{ value: "" | OrderStatus; label: string }> = [
  { value: "", label: "Tất cả" },
  { value: "PENDING_PAYMENT", label: "Chờ thanh toán" },
  { value: "PLACED", label: "Đã đặt hàng" },
  { value: "CONFIRMED", label: "Đã xác nhận" },
  { value: "PROCESSING", label: "Đang chuẩn bị" },
  { value: "SHIPPING", label: "Đang giao" },
  { value: "COMPLETED", label: "Hoàn thành" },
  { value: "CANCELLED", label: "Đã hủy" },
];

export function AccountOrdersClient() {
  const { user, isLoading: authLoading } = useAuth();
  const [statusFilter, setStatusFilter] = useState<"" | OrderStatus>("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<AccountOrderListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSlow, setIsSlow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reorderOrderCode, setReorderOrderCode] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    if (authLoading || !user) return;
    setLoading(true);
    setError(null);
    setIsSlow(false);

    try {
      const res = await fetchAccountOrders(
        {
          page,
          pageSize: 10,
          status: statusFilter || undefined,
        },
        () => setIsSlow(true)
      );
      setData(res);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Không thể tải danh sách đơn hàng của bạn lúc này."
      );
    } finally {
      setLoading(false);
      setIsSlow(false);
    }
  }, [authLoading, user, page, statusFilter]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleSelectStatus = (nextStatus: "" | OrderStatus) => {
    setStatusFilter(nextStatus);
    setPage(1);
  };

  return (
    <AccountShell
      title="Đơn hàng của tôi"
      subtitle="Theo dõi trạng thái xử lý, thanh toán và lịch sử mua sắm của tài khoản."
    >
      <div className="space-y-5">
        {/* Status Filter Tabs */}
        <div
          role="tablist"
          aria-label="Lọc đơn hàng theo trạng thái"
          className="flex items-center gap-2 overflow-x-auto pb-1"
        >
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.value || "ALL"}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectStatus(tab.value)}
                className={`min-h-[44px] px-4 rounded-full border text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? "bg-[#362720] border-[#362720] text-[#FFF8EF]"
                    : "bg-[#FFFFFF] border-[#E8D9C8] text-[#362720] hover:bg-[#FAF1E4]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <ColdStartNotice visible={isSlow} />

        {error ? (
          <StatusBanner tone="error" message={error} onRetry={loadOrders} />
        ) : null}

        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-36 rounded-2xl bg-[#F3E6D6] animate-pulse border border-[#E8D9C8]"
              />
            ))}
          </div>
        ) : !data || data.items.length === 0 ? (
          <div className="rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] p-10 text-center flex flex-col items-center">
            <div className="w-14 h-14 rounded-full bg-[#FAF1E4] border border-[#E8D9C8] flex items-center justify-center mb-4">
              <Package className="w-6 h-6 text-[#9A5138]" strokeWidth={1.5} aria-hidden="true" />
            </div>
            <h2 className="font-display text-2xl font-semibold text-[#362720]">
              {statusFilter
                ? "Không có đơn hàng ở trạng thái này"
                : "Bạn chưa có đơn hàng nào"}
            </h2>
            <p className="text-sm text-[#5F4B41] mt-1.5 max-w-[44ch]">
              {statusFilter
                ? "Hãy thử chọn trạng thái khác hoặc xem toàn bộ đơn hàng của bạn."
                : "Khám phá các dòng mỹ phẩm LEMONADE. và đặt đơn hàng đầu tiên ngay hôm nay."}
            </p>
            <div className="mt-5 flex flex-wrap gap-3 justify-center">
              {statusFilter ? (
                <button
                  type="button"
                  onClick={() => handleSelectStatus("")}
                  className="min-h-[44px] px-5 rounded-lg border border-[#362720] text-[#362720] hover:bg-[#FAF1E4] text-sm font-semibold cursor-pointer"
                >
                  Xem tất cả đơn hàng
                </button>
              ) : null}
              <Link
                href="/products"
                className="min-h-[44px] px-6 rounded-lg bg-[#362720] text-[#FFF8EF] hover:bg-[#4A362C] text-sm font-semibold inline-flex items-center gap-2"
              >
                <span>Khám phá sản phẩm</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="space-y-4">
              {data.items.map((order) => {
                const countLabel =
                  typeof order.itemCount === "number"
                    ? `${order.itemCount} sản phẩm`
                    : order.orderItems
                      ? `${order.orderItems.length} sản phẩm`
                      : null;

                return (
                  <article
                    key={order.orderCode}
                    className="rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] p-5 sm:p-6 shadow-[0_2px_8px_rgba(54,39,32,0.06)] space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-[#E8D9C8]">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/account/orders/${encodeURIComponent(order.orderCode)}`}
                            className="font-semibold text-base text-[#362720] hover:text-[#9A5138] break-anywhere"
                          >
                            {order.orderCode}
                          </Link>
                          {order.couponCodeSnapshot ? (
                            <span className="rounded-full bg-[#FAF1E4] border border-[#D8C3AE] px-2.5 py-0.5 text-[11px] font-semibold text-[#9A5138]">
                              Mã: {order.couponCodeSnapshot}
                            </span>
                          ) : null}
                        </div>
                        <p className="text-xs text-[#5F4B41] mt-1">
                          Đặt lúc {formatViDateTime(order.createdAt)} •{" "}
                          {PAYMENT_METHOD_LABEL[order.paymentMethod]}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2 shrink-0">
                        <OrderStatusBadge status={order.orderStatus} />
                        <PaymentStatusBadge status={order.paymentStatus} />
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="text-sm text-[#5F4B41] space-y-0.5 min-w-0">
                        {order.firstItemName ? (
                          <p className="font-medium text-[#362720] truncate">
                            {order.firstItemName}
                            {countLabel ? ` (${countLabel})` : ""}
                          </p>
                        ) : countLabel ? (
                          <p className="font-medium text-[#362720]">{countLabel}</p>
                        ) : null}
                        <p className="text-xs text-[#5F4B41]">
                          Tổng thanh toán:{" "}
                          <strong className="text-base font-bold text-[#9A5138] tabular-nums">
                            {formatVnd(order.totalAmount)}
                          </strong>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                        {order.orderStatus === "PENDING_PAYMENT" &&
                        (order.paymentStatus === "PENDING" ||
                          order.paymentStatus === "FAILED" ||
                          order.paymentStatus === "EXPIRED") ? (
                          <Link
                            href={`/payment/${encodeURIComponent(order.orderCode)}`}
                            className="min-h-[44px] px-4 rounded-lg bg-[#F5D78E] text-[#362720] border border-[#C98064] hover:bg-[#EFC96E] text-sm font-semibold inline-flex items-center justify-center"
                          >
                            {order.paymentStatus === "PENDING"
                              ? "Thanh toán QR"
                              : "Thử thanh toán lại"}
                          </Link>
                        ) : null}

                        <button
                          type="button"
                          onClick={() => setReorderOrderCode(order.orderCode)}
                          className="min-h-[44px] px-4 rounded-lg border border-[#362720] text-[#362720] hover:bg-[#FAF1E4] text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Mua lại</span>
                        </button>

                        <Link
                          href={`/account/orders/${encodeURIComponent(order.orderCode)}`}
                          className="min-h-[44px] px-4 rounded-lg bg-[#362720] text-[#FFF8EF] hover:bg-[#4A362C] text-sm font-semibold inline-flex items-center gap-1.5"
                        >
                          <span>Xem chi tiết</span>
                          <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {data.totalPages > 1 ? (
              <nav
                aria-label="Phân trang đơn hàng"
                className="flex items-center justify-between gap-4 pt-2"
              >
                <p className="text-xs sm:text-sm text-[#5F4B41] tabular-nums">
                  Trang {data.page} / {data.totalPages} ({data.total} đơn hàng)
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="min-h-[44px] px-3.5 rounded-lg border border-[#D8C3AE] bg-[#FFFFFF] text-[#362720] hover:bg-[#FAF1E4] disabled:opacity-45 text-sm font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                    <span>Trước</span>
                  </button>
                  <button
                    type="button"
                    disabled={page >= data.totalPages}
                    onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
                    className="min-h-[44px] px-3.5 rounded-lg border border-[#D8C3AE] bg-[#FFFFFF] text-[#362720] hover:bg-[#FAF1E4] disabled:opacity-45 text-sm font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>Sau</span>
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </nav>
            ) : null}
          </>
        )}
      </div>

      <ReorderModal
        open={Boolean(reorderOrderCode)}
        orderCode={reorderOrderCode ?? ""}
        onClose={() => setReorderOrderCode(null)}
      />
    </AccountShell>
  );
}
