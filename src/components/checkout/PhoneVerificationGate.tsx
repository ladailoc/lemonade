"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { ApiError, trackOrder } from "@/lib/api-client";
import { setOrderToken } from "@/lib/order-token";
import { saveOrderToHistory } from "@/lib/order-history";
import { trackOrderSchema } from "@/lib/validators";
import { StatusBanner } from "@/components/ui/StatusBanner";

interface PhoneVerificationGateProps {
  orderCode: string;
  onVerified: (token: string) => void;
}

export function PhoneVerificationGate({
  orderCode,
  onVerified,
}: PhoneVerificationGateProps) {
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsed = trackOrderSchema.safeParse({ orderCode, phone });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || "Số điện thoại không hợp lệ.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await trackOrder(parsed.data.orderCode, parsed.data.phone);
      saveOrderToHistory({
        orderCode: res.orderSummary.orderCode,
        createdAt: res.orderSummary.createdAt,
        totalAmount: res.orderSummary.totalAmount,
        paymentMethod: res.orderSummary.paymentMethod,
        orderStatus: res.orderSummary.orderStatus,
        paymentStatus: res.orderSummary.paymentStatus,
        itemCount: res.orderSummary.itemCount,
        firstItemName: res.orderSummary.firstItemName ?? null,
      });
      if (res.orderAccessToken) {
        setOrderToken(orderCode, res.orderAccessToken);
        onVerified(res.orderAccessToken);
      } else {
        setError("Không thể xác minh thông tin đơn hàng lúc này.");
      }
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Không thể xác minh thông tin đơn hàng lúc này."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#FFF8EF] text-[#362720] py-14 px-4">
      <div className="max-w-md mx-auto rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] p-6 sm:p-8 shadow-[0_2px_8px_rgba(54,39,32,0.06)]">
        <div className="w-12 h-12 rounded-full bg-[#F5D78E] border border-[#C98064]/40 flex items-center justify-center mb-4">
          <ShieldCheck className="w-6 h-6 text-[#362720]" strokeWidth={1.75} aria-hidden="true" />
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#362720]">
          Xác minh quyền xem đơn hàng
        </h1>
        <p className="mt-2 text-sm text-[#5F4B41] leading-relaxed">
          Vì lý do bảo mật thông tin cá nhân khi mở trên tab hoặc thiết bị mới, vui lòng nhập số điện thoại đã dùng để đặt đơn hàng{" "}
          <strong className="text-[#362720] break-anywhere">{orderCode}</strong>.
        </p>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          <div>
            <label htmlFor="verify-order-phone" className="block text-sm font-semibold mb-1.5">
              Số điện thoại đặt hàng
            </label>
            <input
              id="verify-order-phone"
              type="tel"
              inputMode="tel"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                if (error) setError(null);
              }}
              placeholder="VD: 0912345678 hoặc +84 912 345 678"
              className="w-full h-12 rounded-lg border border-[#D8C3AE] bg-[#FFFFFF] px-3.5 text-sm"
            />
          </div>

          {error ? <StatusBanner tone="error" message={error} /> : null}

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[48px] rounded-lg bg-[#362720] text-[#FFF8EF] hover:bg-[#4A362C] disabled:opacity-50 text-sm font-semibold cursor-pointer"
          >
            {submitting ? "Đang xác minh..." : "Xác minh và mở đơn hàng"}
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-[#E8D9C8] text-center">
          <Link
            href="/track-order"
            className="text-xs font-medium text-[#5F4B41] hover:text-[#9A5138] underline underline-offset-4"
          >
            Chuyển đến trang Tra cứu đơn hàng
          </Link>
        </div>
      </div>
    </div>
  );
}
