"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ArrowRight, Check, Search, X } from "lucide-react";
import {
  advanceAdminOrder,
  ApiError,
  cancelAdminOrder,
  fetchAdminOrderDetail,
  fetchAdminOrders,
} from "@/lib/api-client";
import { formatViDateTime, formatVnd } from "@/lib/formatters";
import type { AdminOrderRow, OrderDetailResponse, OrderStatus } from "@/types/api";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/checkout/OrderStatusBadges";
import { OrderTimeline } from "@/components/checkout/OrderTimeline";
import { StatusBanner } from "@/components/ui/StatusBanner";

const NEXT_STEP_BY_STATUS: Partial<Record<OrderStatus, "CONFIRMED" | "PROCESSING" | "SHIPPING" | "COMPLETED">> = {
  PLACED: "CONFIRMED",
  CONFIRMED: "PROCESSING",
  PROCESSING: "SHIPPING",
  SHIPPING: "COMPLETED",
};

export function AdminOrdersPanel() {
  const [statusFilter, setStatusFilter] = useState("");
  const [q, setQ] = useState("");
  const [orders, setOrders] = useState<AdminOrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [detail, setDetail] = useState<OrderDetailResponse | null>(null);
  const [codCollected, setCodCollected] = useState(true);
  const [cancelReason, setCancelReason] = useState("");
  const [busyAction, setBusyAction] = useState(false);
  const [actionMsg, setActionMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAdminOrders({
        status: statusFilter || undefined,
        q: q.trim() || undefined,
      });
      setOrders(res.items ?? []);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Không thể tải danh sách đơn hàng.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, q]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const openDetail = async (orderCode: string) => {
    setSelectedCode(orderCode);
    setDetail(null);
    setActionMsg(null);
    setCancelReason("");
    try {
      const res = await fetchAdminOrderDetail(orderCode);
      setDetail(res);
    } catch (err) {
      setActionMsg({
        tone: "error",
        text: err instanceof ApiError ? err.message : "Không tải được chi tiết đơn.",
      });
    }
  };

  const handleAdvance = async (
    orderCode: string,
    targetStatus: "CONFIRMED" | "PROCESSING" | "SHIPPING" | "COMPLETED"
  ) => {
    setBusyAction(true);
    setActionMsg(null);
    try {
      await advanceAdminOrder(
        orderCode,
        targetStatus,
        targetStatus === "COMPLETED" ? codCollected : undefined
      );
      setActionMsg({ tone: "success", text: `Đã chuyển đơn sang ${targetStatus}.` });
      await Promise.all([loadOrders(), openDetail(orderCode)]);
    } catch (err) {
      setActionMsg({
        tone: "error",
        text: err instanceof ApiError ? err.message : "Không thể chuyển trạng thái đơn.",
      });
    } finally {
      setBusyAction(false);
    }
  };

  const handleCancel = async (orderCode: string) => {
    if (cancelReason.trim().length < 3) {
      setActionMsg({ tone: "error", text: "Vui lòng nhập lý do hủy (tối thiểu 3 ký tự)." });
      return;
    }
    setBusyAction(true);
    setActionMsg(null);
    try {
      await cancelAdminOrder(orderCode, cancelReason.trim());
      setActionMsg({ tone: "success", text: "Đã hủy đơn và hoàn trả tồn kho." });
      await Promise.all([loadOrders(), openDetail(orderCode)]);
    } catch (err) {
      setActionMsg({
        tone: "error",
        text: err instanceof ApiError ? err.message : "Không thể hủy đơn này.",
      });
    } finally {
      setBusyAction(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row gap-3 justify-between">
        <div className="flex flex-1 gap-2">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-[#5F4B41] absolute left-3 top-3.5" aria-hidden="true" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Tìm mã đơn, SĐT hoặc tên khách..."
              className="w-full h-11 pl-9 pr-3 rounded-lg bg-[#FFFFFF] border border-[#D8C3AE] text-sm"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Lọc trạng thái đơn"
            className="h-11 px-3 rounded-lg bg-[#FFFFFF] border border-[#D8C3AE] text-sm"
          >
            <option value="">Tất cả trạng thái</option>
            <option value="PENDING_PAYMENT">Chờ thanh toán</option>
            <option value="PLACED">Đã đặt hàng</option>
            <option value="CONFIRMED">Đã xác nhận</option>
            <option value="PROCESSING">Đang chuẩn bị</option>
            <option value="SHIPPING">Đang giao</option>
            <option value="COMPLETED">Hoàn thành</option>
            <option value="CANCELLED">Đã hủy</option>
          </select>
        </div>
      </div>

      {error ? <StatusBanner tone="error" message={error} onRetry={loadOrders} /> : null}

      <div className="rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] overflow-x-auto">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="bg-[#FAF1E4] border-b border-[#E8D9C8] text-[#5F4B41]">
            <tr>
              <th className="px-4 py-3 font-semibold">Mã đơn</th>
              <th className="px-4 py-3 font-semibold">Khách hàng</th>
              <th className="px-4 py-3 font-semibold">Trạng thái</th>
              <th className="px-4 py-3 font-semibold text-right">Tổng tiền</th>
              <th className="px-4 py-3 font-semibold text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8D9C8]">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-[#5F4B41]">
                  Đang tải danh sách đơn hàng...
                </td>
              </tr>
            ) : orders.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-[#5F4B41]">
                  Không có đơn hàng nào khớp bộ lọc.
                </td>
              </tr>
            ) : (
              orders.map((order) => (
                <tr key={order.id} className="hover:bg-[#FFF8EF]">
                  <td className="px-4 py-3 font-semibold text-[#362720]">
                    <div>{order.orderCode}</div>
                    <div className="text-[11px] font-normal text-[#5F4B41]">
                      {formatViDateTime(order.createdAt)} • {order.paymentMethod}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-[#362720]">{order.customerName}</div>
                    <div className="text-xs text-[#5F4B41] tabular-nums">{order.customerPhone}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      <OrderStatusBadge status={order.orderStatus} />
                      <PaymentStatusBadge status={order.paymentStatus} />
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-[#9A5138] tabular-nums">
                    {formatVnd(order.totalAmount)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => openDetail(order.orderCode)}
                      className="min-h-[36px] px-3 rounded-lg bg-[#362720] text-[#FFF8EF] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>Xử lý</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Order Action Modal */}
      {selectedCode ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Quản lý đơn hàng ${selectedCode}`}
          className="fixed inset-0 z-50 bg-[#362720]/50 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-3xl max-h-[90vh] rounded-2xl bg-[#FFF8EF] border border-[#E8D9C8] shadow-xl flex flex-col overflow-hidden">
            <div className="px-6 py-4 bg-[#FFFFFF] border-b border-[#E8D9C8] flex items-center justify-between">
              <h3 className="font-display text-2xl font-bold text-[#362720]">
                Chi tiết &amp; Xử lý {selectedCode}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedCode(null)}
                aria-label="Đóng chi tiết đơn"
                className="w-10 h-10 rounded-lg flex items-center justify-center hover:bg-[#FAF1E4] cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 flex-1">
              {actionMsg ? <StatusBanner tone={actionMsg.tone} message={actionMsg.text} /> : null}

              {!detail ? (
                <div className="h-48 rounded-xl bg-[#F3E6D6] animate-pulse" />
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#FFFFFF] border border-[#E8D9C8] p-4">
                    <div className="text-sm space-y-1">
                      <p>
                        <strong>{detail.order.customerName}</strong> • {detail.order.customerPhone}
                      </p>
                      <p className="text-xs text-[#5F4B41]">
                        {detail.order.addressDetail}, {detail.order.province}
                      </p>
                      <p className="text-xs font-bold text-[#9A5138] tabular-nums">
                        Tổng: {formatVnd(detail.order.totalAmount)} ({detail.order.paymentMethod})
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <OrderStatusBadge status={detail.order.orderStatus} />
                      <PaymentStatusBadge status={detail.order.paymentStatus} />
                    </div>
                  </div>

                  {/* Advance Fulfillment Control */}
                  {NEXT_STEP_BY_STATUS[detail.order.orderStatus] ? (
                    <div className="rounded-xl bg-[#FAF1E4] border border-[#E8D9C8] p-4 space-y-3">
                      <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#9A5138]">
                        Chuyển bước xử lý tiếp theo
                      </p>
                      {NEXT_STEP_BY_STATUS[detail.order.orderStatus] === "COMPLETED" &&
                      detail.order.paymentMethod === "COD" &&
                      detail.order.paymentStatus === "UNPAID" ? (
                        <label className="flex items-center gap-2 text-xs sm:text-sm font-medium cursor-pointer">
                          <input
                            type="checkbox"
                            checked={codCollected}
                            onChange={(e) => setCodCollected(e.target.checked)}
                            className="w-4 h-4 accent-[#362720]"
                          />
                          <span>Xác nhận đã thu đủ tiền mặt COD từ khách hàng</span>
                        </label>
                      ) : null}
                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={() =>
                          handleAdvance(
                            detail.order.orderCode,
                            NEXT_STEP_BY_STATUS[detail.order.orderStatus]!
                          )
                        }
                        className="min-h-[44px] px-5 rounded-lg bg-[#362720] text-[#FFF8EF] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                      >
                        <Check className="w-4 h-4" aria-hidden="true" />
                        <span>
                          Chuyển sang: {NEXT_STEP_BY_STATUS[detail.order.orderStatus]}
                        </span>
                      </button>
                    </div>
                  ) : null}

                  {/* Admin Cancel Control (Unpaid only) */}
                  {detail.order.paymentStatus !== "PAID" &&
                  detail.order.orderStatus !== "CANCELLED" &&
                  detail.order.orderStatus !== "SHIPPING" &&
                  detail.order.orderStatus !== "COMPLETED" ? (
                    <div className="rounded-xl bg-[#FCECEC]/50 border border-[#E8ACAC] p-4 space-y-2.5">
                      <p className="text-xs font-semibold text-[#A62B2B]">
                        Hủy đơn chưa thanh toán &amp; Hoàn tồn kho
                      </p>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={cancelReason}
                          onChange={(e) => setCancelReason(e.target.value)}
                          placeholder="Nhập lý do hủy đơn..."
                          className="flex-1 h-10 rounded-lg px-3 text-sm bg-[#FFFFFF] border border-[#E8ACAC]"
                        />
                        <button
                          type="button"
                          disabled={busyAction}
                          onClick={() => handleCancel(detail.order.orderCode)}
                          className="min-h-[40px] px-4 rounded-lg bg-[#A62B2B] text-[#FFFFFF] text-xs font-semibold cursor-pointer"
                        >
                          Xác nhận hủy đơn
                        </button>
                      </div>
                    </div>
                  ) : null}

                  <OrderTimeline
                    orderStatus={detail.order.orderStatus}
                    paymentStatus={detail.order.paymentStatus}
                    paymentMethod={detail.order.paymentMethod}
                    statusHistory={detail.statusHistory ?? []}
                  />
                </>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
