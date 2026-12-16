"use client";

import React from "react";
import { Check, Clock, PackageCheck, ShoppingBag, Truck, XCircle } from "lucide-react";
import { formatViDateTime } from "@/lib/formatters";
import type {
  OrderStatus,
  OrderStatusHistoryItem,
  PaymentMethod,
  PaymentStatus,
} from "@/types/api";

interface TimelineStepDef {
  status: OrderStatus;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}

const COD_STEPS: TimelineStepDef[] = [
  {
    status: "PLACED",
    title: "Đã đặt hàng",
    description: "Hệ thống đã tiếp nhận đơn COD.",
    icon: ShoppingBag,
  },
  {
    status: "CONFIRMED",
    title: "Đã xác nhận",
    description: "Nhân viên đã xác nhận thông tin.",
    icon: Check,
  },
  {
    status: "PROCESSING",
    title: "Đang chuẩn bị",
    description: "Đóng gói sản phẩm cẩn thận.",
    icon: PackageCheck,
  },
  {
    status: "SHIPPING",
    title: "Đang giao hàng",
    description: "Đơn vị vận chuyển đang giao.",
    icon: Truck,
  },
  {
    status: "COMPLETED",
    title: "Hoàn thành",
    description: "Đã giao & thu COD thành công.",
    icon: Check,
  },
];

const PREPAID_STEPS: TimelineStepDef[] = [
  {
    status: "PENDING_PAYMENT",
    title: "Chờ thanh toán",
    description: "Chờ xác nhận QR Sandbox (15 phút).",
    icon: Clock,
  },
  {
    status: "PLACED",
    title: "Đã thanh toán",
    description: "Xác nhận thanh toán thành công.",
    icon: Check,
  },
  {
    status: "CONFIRMED",
    title: "Đã xác nhận",
    description: "Đơn hàng sẵn sàng đóng gói.",
    icon: Check,
  },
  {
    status: "PROCESSING",
    title: "Đang chuẩn bị",
    description: "Đang chuẩn bị hàng xuất kho.",
    icon: PackageCheck,
  },
  {
    status: "SHIPPING",
    title: "Đang giao hàng",
    description: "Đang giao đến địa chỉ của bạn.",
    icon: Truck,
  },
  {
    status: "COMPLETED",
    title: "Hoàn thành",
    description: "Đơn hàng đã giao thành công.",
    icon: Check,
  },
];

export function OrderTimeline({
  orderStatus,
  paymentStatus,
  paymentMethod,
  statusHistory = [],
}: {
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  statusHistory?: OrderStatusHistoryItem[];
}) {
  const steps = paymentMethod === "BANK_TRANSFER" ? PREPAID_STEPS : COD_STEPS;
  const timestampByStatus = new Map<OrderStatus, string>();

  for (const item of statusHistory) {
    if (!timestampByStatus.has(item.newStatus)) {
      timestampByStatus.set(item.newStatus, item.createdAt);
    }
  }

  const currentIdx = steps.findIndex((s) => s.status === orderStatus);
  const cancelEntry = statusHistory.find((h) => h.newStatus === "CANCELLED");

  return (
    <section
      aria-label="Tiến trình xử lý đơn hàng"
      className="rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-2xl font-semibold text-[#362720]">
          Tiến trình đơn hàng
        </h3>
        {orderStatus === "PENDING_PAYMENT" && (paymentStatus === "FAILED" || paymentStatus === "EXPIRED") ? (
          <span className="rounded-full bg-[#FCECEC] border border-[#E8ACAC] text-[#A62B2B] px-3 py-1 text-xs font-semibold">
            {paymentStatus === "EXPIRED" ? "Phiên thanh toán hết hạn" : "Thanh toán thất bại"}
          </span>
        ) : null}
      </div>

      {orderStatus === "CANCELLED" ? (
        <div className="rounded-xl bg-[#FCECEC] border border-[#E8ACAC] p-4 flex items-start gap-3">
          <XCircle className="w-5 h-5 text-[#A62B2B] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="text-sm text-[#A62B2B]">
            <p className="font-semibold">Đơn hàng đã được hủy</p>
            <p className="text-xs mt-1">
              {cancelEntry
                ? `Thời điểm hủy: ${formatViDateTime(cancelEntry.createdAt)}${cancelEntry.note ? ` — ${cancelEntry.note}` : ""}`
                : "Đơn hàng đã bị hủy và giải phóng tồn kho theo quy định."}
            </p>
          </div>
        </div>
      ) : (
        <>
          {/* Horizontal Desktop / Vertical Mobile Timeline */}
          <ol className="flex flex-col md:flex-row gap-3 md:gap-2">
            {steps.map((step, idx) => {
              const Icon = step.icon;
              const recordedAt = timestampByStatus.get(step.status);
              const isCompleted = currentIdx > idx || orderStatus === "COMPLETED";
              const isCurrent = currentIdx === idx && orderStatus !== "COMPLETED";
              const hasReached = currentIdx >= idx;

              return (
                <li
                  key={step.status}
                  className={`flex-1 flex md:flex-col items-start md:items-center gap-3 md:gap-2 p-3 rounded-xl border text-left md:text-center transition-colors ${
                    isCurrent
                      ? "bg-[#FDF3DF] border-[#C98064]"
                      : isCompleted
                        ? "bg-[#EAF5EE] border-[#A9D7BF]"
                        : "bg-[#FAF1E4]/60 border-[#E8D9C8]"
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 border ${
                      isCompleted
                        ? "bg-[#1E6B47] border-[#1E6B47] text-[#FFF8EF]"
                        : isCurrent
                          ? "bg-[#362720] border-[#362720] text-[#FFF8EF]"
                          : "bg-[#FFFFFF] border-[#D8C3AE] text-[#5F4B41]"
                    }`}
                  >
                    <Icon className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-xs sm:text-sm font-semibold ${
                        hasReached ? "text-[#362720]" : "text-[#5F4B41]"
                      }`}
                    >
                      {step.title}
                    </p>
                    <p className="text-[11px] text-[#5F4B41] mt-0.5 leading-snug">
                      {step.description}
                    </p>
                    {recordedAt ? (
                      <p className="text-[11px] font-medium text-[#9A5138] mt-1 tabular-nums">
                        {formatViDateTime(recordedAt)}
                      </p>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ol>

          {statusHistory.length === 0 ? (
            <p className="text-xs text-[#5F4B41] italic">
              * Đơn hàng lịch sử trước khi áp dụng nhật ký chi tiết chỉ hiển thị trạng thái hiện tại trên hệ thống.
            </p>
          ) : null}
        </>
      )}
    </section>
  );
}
