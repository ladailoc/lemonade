"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, ShoppingBag, X } from "lucide-react";
import { useCart } from "@/store/cart-store";
import { useUiOverlay } from "@/store/ui-overlay-context";
import { ApiError, previewOrderReorder } from "@/lib/api-client";
import { formatVnd } from "@/lib/formatters";
import type { ReorderPreviewResponse } from "@/types/api";
import { EditorialImage } from "@/components/ui/EditorialImage";
import { StatusBanner } from "@/components/ui/StatusBanner";

export function ReorderModal({
  open,
  orderCode,
  orderToken,
  onClose,
}: {
  open: boolean;
  orderCode: string;
  orderToken?: string | null;
  onClose: () => void;
}) {
  const { addItem } = useCart();
  const { setOverlayOpen } = useUiOverlay();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<ReorderPreviewResponse | null>(null);
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());
  const [addedDone, setAddedDone] = useState(false);

  useEffect(() => {
    setOverlayOpen("reorder-modal", open);
    return () => setOverlayOpen("reorder-modal", false);
  }, [open, setOverlayOpen]);

  useEffect(() => {
    if (!open || !orderCode) return;
    let active = true;
    setLoading(true);
    setError(null);
    setAddedDone(false);

    previewOrderReorder(orderCode, orderToken)
      .then((res) => {
        if (!active) return;
        setPreview(res);
        setSelectedKeys(
          new Set(res.validItems.map((i) => `${i.productId}::${i.variantId ?? "default"}`))
        );
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof ApiError
            ? err.message
            : "Không thể kiểm tra trạng thái sản phẩm để mua lại lúc này."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [open, orderCode, orderToken]);

  if (!open) return null;

  const toggleKey = (key: string) => {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const handleConfirmAdd = () => {
    if (!preview) return;
    let addedCount = 0;
    for (const item of preview.validItems) {
      const key = `${item.productId}::${item.variantId ?? "default"}`;
      if (!selectedKeys.has(key)) continue;
      addItem({
        productId: item.productId,
        variantId: item.variantId,
        slug: item.slug,
        name: item.productName,
        variantName: item.variantName,
        thumbnailUrl: item.thumbnailUrl,
        snapshotPrice: item.currentUnitPrice,
        maxStock: item.availableStock,
        quantity: item.adjustedQuantity,
      });
      addedCount += 1;
    }
    if (addedCount > 0) {
      setAddedDone(true);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Mua lại đơn hàng ${orderCode}`}
      className="fixed inset-0 z-50 bg-[#362720]/50 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-xl rounded-2xl bg-[#FFF8EF] border border-[#E8D9C8] shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 border-b border-[#E8D9C8] bg-[#FFFFFF] flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#362720]">
              Mua lại đơn {orderCode}
            </h2>
            <p className="text-xs text-[#5F4B41]">
              Giá và tồn kho được cập nhật theo thời điểm hiện tại; giỏ hàng cũ của bạn được giữ nguyên.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại mua lại"
            className="w-11 h-11 rounded-lg flex items-center justify-center hover:bg-[#FAF1E4] cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {loading ? (
            <div className="space-y-3">
              {[1, 2].map((i) => (
                <div key={i} className="h-20 rounded-xl bg-[#F3E6D6] animate-pulse" />
              ))}
            </div>
          ) : error ? (
            <StatusBanner tone="error" message={error} />
          ) : addedDone ? (
            <div className="rounded-xl bg-[#EAF5EE] border border-[#A9D7BF] p-6 text-center space-y-3">
              <CheckCircle2 className="w-9 h-9 text-[#1E6B47] mx-auto" aria-hidden="true" />
              <h3 className="font-display text-2xl font-bold text-[#362720]">
                Đã thêm sản phẩm vào giỏ hàng!
              </h3>
              <p className="text-sm text-[#5F4B41]">
                Sản phẩm hợp lệ đã được thêm theo giá hiện tại (không ghi đè sản phẩm có sẵn trong giỏ và không tự áp mã giảm giá cũ).
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <Link
                  href="/cart"
                  onClick={onClose}
                  className="min-h-[44px] px-5 rounded-lg bg-[#362720] text-[#FFF8EF] text-sm font-semibold inline-flex items-center gap-2"
                >
                  <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                  <span>Đi tới Giỏ hàng</span>
                </Link>
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[44px] px-5 rounded-lg border border-[#362720] text-[#362720] text-sm font-semibold cursor-pointer"
                >
                  Đóng
                </button>
              </div>
            </div>
          ) : preview ? (
            <>
              {!preview.canAddAny ? (
                <StatusBanner
                  tone="error"
                  title="Không còn sản phẩm khả dụng"
                  message="Tất cả sản phẩm trong đơn hàng này hiện đã hết hàng hoặc ngừng kinh doanh."
                />
              ) : null}

              {preview.validItems.length > 0 ? (
                <div className="space-y-2.5">
                  <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#9A5138]">
                    Sản phẩm có thể mua lại ({preview.validItems.length})
                  </p>
                  {preview.validItems.map((item) => {
                    const key = `${item.productId}::${item.variantId ?? "default"}`;
                    const checked = selectedKeys.has(key);
                    return (
                      <label
                        key={key}
                        className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                          checked
                            ? "border-[#362720] bg-[#FFFFFF]"
                            : "border-[#E8D9C8] bg-[#FAF1E4]/50 opacity-75"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleKey(key)}
                          className="mt-1 w-4 h-4 accent-[#362720] shrink-0"
                        />
                        <div className="w-12 h-14 rounded-lg overflow-hidden bg-[#FAF1E4] border border-[#E8D9C8] shrink-0">
                          <EditorialImage
                            src={item.thumbnailUrl}
                            alt={item.productName}
                            width={56}
                            height={64}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-[#362720] line-clamp-1">
                            {item.productName}
                          </p>
                          {item.variantName ? (
                            <p className="text-xs text-[#5F4B41]">{item.variantName}</p>
                          ) : null}
                          <div className="flex flex-wrap items-center gap-2 mt-1 text-xs">
                            <span className="font-bold text-[#9A5138] tabular-nums">
                              {formatVnd(item.currentUnitPrice)}
                            </span>
                            {item.priceChanged ? (
                              <span className="text-[#5F4B41] line-through tabular-nums">
                                {formatVnd(item.oldUnitPrice)}
                              </span>
                            ) : null}
                            <span className="text-[#5F4B41] tabular-nums">
                              × SL: {item.adjustedQuantity}
                            </span>
                            {item.quantityAdjusted ? (
                              <span className="rounded bg-[#FDF3DF] text-[#8C530A] px-1.5 py-0.5 text-[10px] font-semibold">
                                Giảm SL theo tồn kho
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              ) : null}

              {preview.unavailableItems.length > 0 ? (
                <div className="space-y-2 pt-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#A62B2B]">
                    Sản phẩm không còn khả dụng ({preview.unavailableItems.length})
                  </p>
                  {preview.unavailableItems.map((u, idx) => (
                    <div
                      key={`${u.productId}-${u.variantId ?? idx}`}
                      className="flex items-start gap-3 p-3 rounded-xl bg-[#FCECEC]/60 border border-[#E8ACAC] text-xs"
                    >
                      <AlertTriangle className="w-4 h-4 text-[#A62B2B] shrink-0 mt-0.5" aria-hidden="true" />
                      <div>
                        <p className="font-semibold text-[#362720]">
                          {u.productName} {u.variantName ? `— ${u.variantName}` : ""}
                        </p>
                        <p className="text-[#A62B2B] mt-0.5">{u.reasonMessage}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}
            </>
          ) : null}
        </div>

        {!addedDone ? (
          <div className="px-6 py-4 border-t border-[#E8D9C8] bg-[#FFFFFF] flex flex-wrap justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-5 rounded-lg border border-[#D8C3AE] text-[#362720] text-sm font-semibold cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={!preview?.canAddAny || selectedKeys.size === 0}
              onClick={handleConfirmAdd}
              className="min-h-[44px] px-5 rounded-lg bg-[#362720] text-[#FFF8EF] hover:bg-[#4A362C] disabled:opacity-45 text-sm font-semibold cursor-pointer"
            >
              Thêm {selectedKeys.size} sản phẩm vào giỏ
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
