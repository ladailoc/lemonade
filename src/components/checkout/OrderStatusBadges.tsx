import React from "react";
import type { OrderStatus, PaymentMethod, PaymentStatus } from "@/types/api";

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING_PAYMENT: "Chờ thanh toán",
  PLACED: "Đã đặt hàng",
  CONFIRMED: "Đã xác nhận",
  PROCESSING: "Đang chuẩn bị",
  SHIPPING: "Đang giao hàng",
  COMPLETED: "Hoàn thành",
  CANCELLED: "Đã hủy",
};

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  UNPAID: "Chưa thanh toán (COD)",
  PENDING: "Đang chờ thanh toán",
  PAID: "Đã thanh toán",
  FAILED: "Thanh toán thất bại",
  EXPIRED: "Hết hạn thanh toán",
};

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  COD: "Thanh toán khi nhận hàng (COD)",
  BANK_TRANSFER: "Chuyển khoản ngân hàng QR (Sandbox)",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const tone =
    status === "COMPLETED" || status === "PLACED" || status === "CONFIRMED"
      ? "bg-[#EAF5EE] text-[#1E6B47] border-[#A9D7BF]"
      : status === "CANCELLED"
        ? "bg-[#FCECEC] text-[#A62B2B] border-[#E8ACAC]"
        : status === "PENDING_PAYMENT"
          ? "bg-[#FDF3DF] text-[#8C530A] border-[#E9C47A]"
          : "bg-[#EBF4FA] text-[#22577A] border-[#A6CBE3]";

  return (
    <span className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${tone}`}>
      {ORDER_STATUS_LABEL[status] || status}
    </span>
  );
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const tone =
    status === "PAID"
      ? "bg-[#EAF5EE] text-[#1E6B47] border-[#A9D7BF]"
      : status === "FAILED" || status === "EXPIRED"
        ? "bg-[#FCECEC] text-[#A62B2B] border-[#E8ACAC]"
        : status === "PENDING"
          ? "bg-[#FDF3DF] text-[#8C530A] border-[#E9C47A]"
          : "bg-[#EBF4FA] text-[#22577A] border-[#A6CBE3]";

  return (
    <span className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${tone}`}>
      {PAYMENT_STATUS_LABEL[status] || status}
    </span>
  );
}
