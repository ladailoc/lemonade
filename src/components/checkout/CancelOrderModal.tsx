"use client";

import React, { useEffect, useRef } from "react";
import { AlertCircle, X } from "lucide-react";
import { useUiOverlay } from "@/store/ui-overlay-context";

interface CancelOrderModalProps {
  open: boolean;
  orderCode: string;
  cancelling: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function CancelOrderModal({
  open,
  orderCode,
  cancelling,
  onConfirm,
  onClose,
}: CancelOrderModalProps) {
  const { setOverlayOpen } = useUiOverlay();
  const cancelBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    setOverlayOpen("cancel-order-modal", open);
    return () => setOverlayOpen("cancel-order-modal", false);
  }, [open, setOverlayOpen]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    cancelBtnRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !cancelling) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, cancelling, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-[#362720]/50"
        aria-hidden="true"
        onClick={() => !cancelling && onClose()}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cancel-order-title"
        className="relative z-10 w-full max-w-[460px] rounded-2xl bg-[#FFF8EF] text-[#362720] border border-[#E8D9C8] shadow-[0_16px_40px_rgba(54,39,32,0.2)] p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 text-[#A62B2B]">
            <AlertCircle className="w-6 h-6 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <h2 id="cancel-order-title" className="font-display text-2xl font-bold text-[#362720]">
              Xác nhận hủy đơn hàng?
            </h2>
          </div>
          <button
            type="button"
            disabled={cancelling}
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-[#FAF1E4] cursor-pointer"
          >
            <X className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <p className="mt-3 text-sm text-[#5F4B41] leading-relaxed">
          Bạn chắc chắn muốn hủy đơn hàng{" "}
          <strong className="text-[#362720] break-anywhere">{orderCode}</strong>? Thao tác này sẽ hoàn trả tồn kho giữ chỗ và không thể hoàn tác.
        </p>

        <div className="mt-6 flex flex-col-reverse sm:flex-row gap-3">
          <button
            ref={cancelBtnRef}
            type="button"
            disabled={cancelling}
            onClick={onClose}
            className="flex-1 min-h-[44px] rounded-lg border border-[#362720] text-[#362720] hover:bg-[#FAF1E4] text-sm font-semibold cursor-pointer"
          >
            Giữ lại đơn hàng
          </button>
          <button
            type="button"
            disabled={cancelling}
            onClick={onConfirm}
            className="flex-1 min-h-[44px] rounded-lg bg-[#A62B2B] text-[#FFFFFF] hover:bg-[#8B2222] disabled:opacity-50 text-sm font-semibold cursor-pointer"
          >
            {cancelling ? "Đang hủy..." : "Xác nhận hủy đơn"}
          </button>
        </div>
      </div>
    </div>
  );
}
