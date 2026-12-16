"use client";

import React, { useEffect, useRef } from "react";
import { AlertTriangle, X } from "lucide-react";
import { formatVnd } from "@/lib/formatters";
import type { PricingSummary } from "@/types/api";
import { useUiOverlay } from "@/store/ui-overlay-context";

interface PriceChangeModalProps {
  open: boolean;
  oldSubtotal: number;
  oldTotal: number;
  newPricing: PricingSummary | null;
  onConfirmNewPrice: () => void;
  onBackToCart: () => void;
}

export function PriceChangeModal({
  open,
  oldSubtotal,
  oldTotal,
  newPricing,
  onConfirmNewPrice,
  onBackToCart,
}: PriceChangeModalProps) {
  const { setOverlayOpen } = useUiOverlay();
  const confirmBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    setOverlayOpen("price-change-modal", open);
    return () => setOverlayOpen("price-change-modal", false);
  }, [open, setOverlayOpen]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    confirmBtnRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onBackToCart();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onBackToCart]);

  if (!open || !newPricing) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-[#362720]/50 backdrop-blur-[1px]"
        aria-hidden="true"
        onClick={onBackToCart}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="price-change-modal-title"
        className="relative z-10 w-full max-w-[520px] rounded-2xl bg-[#FFF8EF] text-[#362720] border border-[#E8D9C8] shadow-[0_16px_40px_rgba(54,39,32,0.2)] p-6 sm:p-7"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 text-[#8C530A]">
            <div className="w-10 h-10 rounded-full bg-[#FDF3DF] border border-[#E9C47A] flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <h2 id="price-change-modal-title" className="font-display text-2xl font-bold text-[#362720]">
              Giá sản phẩm vừa thay đổi
            </h2>
          </div>
          <button
            type="button"
            onClick={onBackToCart}
            aria-label="Đóng thông báo"
            className="w-10 h-10 rounded-lg flex items-center justify-center hover:bg-[#FAF1E4] cursor-pointer"
          >
            <X className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <p className="mt-3 text-sm text-[#5F4B41] leading-relaxed">
          Hệ thống vừa cập nhật giá bán hoặc phí vận chuyển mới nhất từ máy chủ. Vui lòng xem lại và xác nhận mức thanh toán mới trước khi đặt hàng.
        </p>

        <div className="mt-5 rounded-xl bg-[#FFFFFF] border border-[#E8D9C8] divide-y divide-[#E8D9C8] text-sm">
          <div className="p-3.5 flex items-center justify-between gap-3">
            <span className="text-[#5F4B41]">Tạm tính</span>
            <div className="text-right tabular-nums">
              <span className="line-through text-[#5F4B41] mr-2">{formatVnd(oldSubtotal)}</span>
              <span className="font-bold text-[#362720]">{formatVnd(newPricing.subtotal)}</span>
            </div>
          </div>
          <div className="p-3.5 flex items-center justify-between gap-3">
            <span className="text-[#5F4B41]">Phí vận chuyển mới</span>
            <span className="font-semibold text-[#362720] tabular-nums">
              {newPricing.shippingFee === 0 ? "Miễn phí (0đ)" : formatVnd(newPricing.shippingFee)}
            </span>
          </div>
          <div className="p-3.5 flex items-center justify-between gap-3 bg-[#FAF1E4]">
            <span className="font-semibold text-[#362720]">Tổng thanh toán mới</span>
            <div className="text-right tabular-nums">
              <span className="line-through text-[#5F4B41] mr-2">{formatVnd(oldTotal)}</span>
              <span className="text-lg font-bold text-[#9A5138]">
                {formatVnd(newPricing.totalAmount)}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col-reverse sm:flex-row gap-3">
          <button
            type="button"
            onClick={onBackToCart}
            className="flex-1 min-h-[44px] px-4 rounded-lg border border-[#362720] text-[#362720] hover:bg-[#FAF1E4] text-sm font-semibold cursor-pointer"
          >
            Quay lại giỏ hàng
          </button>
          <button
            ref={confirmBtnRef}
            type="button"
            onClick={onConfirmNewPrice}
            className="flex-1 min-h-[44px] px-4 rounded-lg bg-[#362720] text-[#FFF8EF] hover:bg-[#4A362C] text-sm font-semibold cursor-pointer"
          >
            Xác nhận giá mới và tiếp tục
          </button>
        </div>
      </div>
    </div>
  );
}
