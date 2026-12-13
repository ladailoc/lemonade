"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, PackageSearch } from "lucide-react";
import { ApiError, trackOrder } from "@/lib/api-client";
import { formatViDateTime, formatVnd } from "@/lib/formatters";
import { setOrderToken } from "@/lib/order-token";
import { trackOrderSchema } from "@/lib/validators";
import type { TrackOrderSummary } from "@/types/api";
import { ColdStartNotice, StatusBanner } from "@/components/ui/StatusBanner";
import {
  OrderStatusBadge,
  PAYMENT_METHOD_LABEL,
  PaymentStatusBadge,
} from "@/components/checkout/OrderStatusBadges";

export function TrackOrderClient() {
  const [orderCode, setOrderCode] = useState("");
  const [phone, setPhone] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [isSlow, setIsSlow] = useState(false);
  const [result, setResult] = useState<TrackOrderSummary | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    setApiError(null);
    setResult(null);

    const parsed = trackOrderSchema.safeParse({ orderCode, phone });
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || "form");
        if (!errs[key]) errs[key] = issue.message;
      }
      setFieldErrors(errs);
      return;
    }

    setLoading(true);
    setIsSlow(false);

    try {
      const res = await trackOrder(
        parsed.data.orderCode,
        parsed.data.phone,
        () => setIsSlow(true)
      );
      setOrderToken(res.orderSummary.orderCode, res.orderAccessToken);
      setResult(res.orderSummary);
    } catch (err) {
      setApiError(
        err instanceof ApiError
          ? err.message
          : "Không tìm thấy đơn hàng khớp với thông tin đã nhập."
      );
    } finally {
      setLoading(false);
      setIsSlow(false);
    }
  };

  return (
    <div className="bg-[#FFF8EF] text-[#362720] py-12 sm:py-16 px-4">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-full bg-[#F5D78E] border border-[#C98064]/40 flex items-center justify-center mx-auto mb-3">
            <PackageSearch className="w-6 h-6 text-[#362720]" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-[#362720]">
            Tra cứu đơn hàng
          </h1>
          <p className="text-sm sm:text-base text-[#5F4B41] max-w-[48ch] mx-auto">
            Nhập mã đơn hàng và số điện thoại đặt hàng để kiểm tra trạng thái thanh toán và giao nhận.
          </p>
        </div>

        <ColdStartNotice visible={isSlow} />

        <form
          onSubmit={handleSubmit}
          noValidate
          className="rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] p-6 sm:p-8 space-y-4 shadow-[0_2px_8px_rgba(54,39,32,0.06)]"
        >
          <div>
            <label htmlFor="track-order-code" className="block text-sm font-semibold mb-1.5">
              Mã đơn hàng <span className="text-[#A62B2B]">*</span>
            </label>
            <input
              id="track-order-code"
              type="text"
              value={orderCode}
              onChange={(e) => {
                setOrderCode(e.target.value);
                if (fieldErrors.orderCode) setFieldErrors((f) => ({ ...f, orderCode: "" }));
              }}
              placeholder="VD: LMN-20261213-A1B2C3"
              className={`w-full h-12 rounded-lg px-3.5 text-sm border ${
                fieldErrors.orderCode
                  ? "border-[#A62B2B] bg-[#FCECEC]"
                  : "border-[#D8C3AE] bg-[#FFFFFF]"
              }`}
            />
            {fieldErrors.orderCode ? (
              <p role="alert" className="mt-1 text-xs text-[#A62B2B] font-medium">
                {fieldErrors.orderCode}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="track-order-phone" className="block text-sm font-semibold mb-1.5">
              Số điện thoại đặt hàng <span className="text-[#A62B2B]">*</span>
            </label>
            <input
              id="track-order-phone"
              type="tel"
              inputMode="tel"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                if (fieldErrors.phone) setFieldErrors((f) => ({ ...f, phone: "" }));
              }}
              placeholder="VD: 0912345678 hoặc +84 912 345 678"
              className={`w-full h-12 rounded-lg px-3.5 text-sm border ${
                fieldErrors.phone
                  ? "border-[#A62B2B] bg-[#FCECEC]"
                  : "border-[#D8C3AE] bg-[#FFFFFF]"
              }`}
            />
            {fieldErrors.phone ? (
              <p role="alert" className="mt-1 text-xs text-[#A62B2B] font-medium">
                {fieldErrors.phone}
              </p>
            ) : null}
          </div>

          {apiError ? <StatusBanner tone="error" message={apiError} /> : null}

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[48px] rounded-lg bg-[#362720] text-[#FFF8EF] hover:bg-[#4A362C] disabled:opacity-50 text-sm sm:text-base font-semibold cursor-pointer"
          >
            {loading ? "Đang tra cứu..." : "Tra cứu đơn hàng"}
          </button>
        </form>

        {result ? (
          <div className="rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] p-6 sm:p-8 space-y-5 shadow-[0_2px_8px_rgba(54,39,32,0.06)]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E8D9C8]">
              <div>
                <p className="text-xs uppercase tracking-wider text-[#5F4B41] font-semibold">
                  Kết quả tra cứu (đã ẩn một phần thông tin cá nhân)
                </p>
                <h2 className="font-display text-2xl font-bold text-[#362720] mt-1 break-anywhere">
                  {result.orderCode}
                </h2>
              </div>
              <div className="flex flex-wrap gap-2">
                <OrderStatusBadge status={result.orderStatus} />
                <PaymentStatusBadge status={result.paymentStatus} />
              </div>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-xs text-[#5F4B41]">Người nhận</dt>
                <dd className="font-semibold mt-0.5">{result.customerNameMasked}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#5F4B41]">Số điện thoại</dt>
                <dd className="font-semibold mt-0.5 tabular-nums">{result.phoneMasked}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-[#5F4B41]">Địa chỉ giao hàng</dt>
                <dd className="font-semibold mt-0.5 break-anywhere">{result.addressMasked}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#5F4B41]">Phương thức</dt>
                <dd className="font-semibold mt-0.5">{PAYMENT_METHOD_LABEL[result.paymentMethod]}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#5F4B41]">Tổng thanh toán</dt>
                <dd className="font-bold text-[#9A5138] mt-0.5 tabular-nums">
                  {formatVnd(result.totalAmount)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#5F4B41]">Ngày đặt</dt>
                <dd className="font-semibold mt-0.5">{formatViDateTime(result.createdAt)}</dd>
              </div>
            </dl>

            <div className="pt-4 border-t border-[#E8D9C8] flex flex-wrap gap-3">
              {result.orderStatus === "PENDING_PAYMENT" ? (
                <Link
                  href={`/payment/${encodeURIComponent(result.orderCode)}`}
                  className="min-h-[44px] px-5 rounded-lg bg-[#362720] text-[#FFF8EF] hover:bg-[#4A362C] text-sm font-semibold inline-flex items-center gap-2"
                >
                  <span>Mở cổng thanh toán Sandbox</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                </Link>
              ) : null}
              <Link
                href={`/order-result/${encodeURIComponent(result.orderCode)}`}
                className="min-h-[44px] px-5 rounded-lg border border-[#362720] text-[#362720] hover:bg-[#FAF1E4] text-sm font-semibold inline-flex items-center gap-2"
              >
                <span>Mở chi tiết đơn hàng</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              </Link>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
