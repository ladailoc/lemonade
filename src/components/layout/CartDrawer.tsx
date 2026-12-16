"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2, Truck, X } from "lucide-react";
import { useCart } from "@/store/cart-store";
import { useSiteConfig } from "@/store/site-config-context";
import { computeShippingFee, formatVnd } from "@/lib/formatters";
import { MAX_LINE_QUANTITY } from "@/store/buy-now-store";
import { EditorialImage } from "@/components/ui/EditorialImage";
import { useUiOverlay } from "@/store/ui-overlay-context";

export function CartDrawer() {
  const {
    items,
    isDrawerOpen,
    closeDrawer,
    totalQuantity,
    subtotal,
    cartNotice,
    updateQuantity,
    removeItem,
  } = useCart();
  const siteConfig = useSiteConfig();
  const { setOverlayOpen } = useUiOverlay();
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  const freeShipThreshold = siteConfig.shipping.freeShipThreshold;
  const standardFee = siteConfig.shipping.standardFee;
  const estimatedShipping = computeShippingFee(subtotal, freeShipThreshold, standardFee);
  const remainingForFreeShip = Math.max(0, freeShipThreshold - subtotal);
  const progressPct = Math.min(100, Math.round((subtotal / freeShipThreshold) * 100));

  useEffect(() => {
    setOverlayOpen("cart-drawer", isDrawerOpen);
    return () => setOverlayOpen("cart-drawer", false);
  }, [isDrawerOpen, setOverlayOpen]);

  useEffect(() => {
    if (!isDrawerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtnRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeDrawer();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isDrawerOpen, closeDrawer]);

  if (!isDrawerOpen) return null;

  return (
    <div className="fixed inset-0 z-50">
      <div
        className="fixed inset-0 bg-[#362720]/45 backdrop-blur-[1px]"
        aria-hidden="true"
        onClick={closeDrawer}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-drawer-title"
        className="fixed inset-y-0 right-0 w-full max-w-[420px] bg-[#FFF8EF] text-[#362720] shadow-[0_16px_40px_rgba(54,39,32,0.16)] flex flex-col border-l border-[#E8D9C8]"
      >
        {/* Header */}
        <div className="px-5 h-16 border-b border-[#E8D9C8] flex items-center justify-between shrink-0">
          <h2 id="cart-drawer-title" className="font-sans text-lg font-semibold">
            Giỏ hàng ({totalQuantity})
          </h2>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={closeDrawer}
            aria-label="Đóng giỏ hàng"
            className="w-11 h-11 rounded-lg flex items-center justify-center hover:bg-[#FAF1E4] cursor-pointer"
          >
            <X className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        {/* Freeship Progress */}
        <div className="px-5 py-3 bg-[#FAF1E4] border-b border-[#E8D9C8] shrink-0">
          <div className="flex items-center gap-2 text-xs font-medium text-[#362720]">
            <Truck className="w-4 h-4 text-[#9A5138] shrink-0" strokeWidth={1.75} aria-hidden="true" />
            {subtotal === 0 ? (
              <span>Miễn phí vận chuyển cho đơn từ {formatVnd(freeShipThreshold)}.</span>
            ) : remainingForFreeShip > 0 ? (
              <span>
                Mua thêm{" "}
                <strong className="tabular-nums text-[#9A5138]">
                  {formatVnd(remainingForFreeShip)}
                </strong>{" "}
                để được miễn phí vận chuyển
              </span>
            ) : (
              <span className="text-[#1E6B47] font-semibold">
                Đơn hàng của bạn được Miễn phí vận chuyển (0đ)
              </span>
            )}
          </div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-[#E8D9C8] overflow-hidden">
            <div
              className="h-full bg-[#C98064] transition-[width] duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {cartNotice ? (
          <div
            role="status"
            aria-live="polite"
            className="mx-5 mt-3 rounded-lg bg-[#FDF3DF] border border-[#E9C47A] px-3 py-2 text-xs text-[#8C530A]"
          >
            {cartNotice}
          </div>
        ) : null}

        {/* Items List */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {items.length === 0 ? (
            <div className="py-12 text-center flex flex-col items-center">
              <div className="w-14 h-14 rounded-full bg-[#FAF1E4] border border-[#E8D9C8] flex items-center justify-center mb-4">
                <ShoppingBag className="w-6 h-6 text-[#9A5138]" strokeWidth={1.5} aria-hidden="true" />
              </div>
              <p className="font-display text-xl font-semibold text-[#362720]">
                Giỏ hàng đang trống
              </p>
              <p className="text-sm text-[#5F4B41] mt-1 max-w-[260px]">
                Khám phá các dòng son môi, phấn nước và trang điểm mắt từ LEMONADE.
              </p>
              <Link
                href="/products"
                onClick={closeDrawer}
                className="mt-5 min-h-[44px] px-5 rounded-lg bg-[#362720] text-[#FFF8EF] text-sm font-semibold inline-flex items-center justify-center"
              >
                Tiếp tục mua sắm
              </Link>
            </div>
          ) : (
            items.map((item) => {
              const cap = Math.max(1, Math.min(MAX_LINE_QUANTITY, item.maxStock || MAX_LINE_QUANTITY));
              const key = `${item.productId}-${item.variantId ?? "default"}`;
              return (
                <div
                  key={key}
                  className="flex gap-3 pb-4 border-b border-[#E8D9C8] last:border-b-0"
                >
                  <Link
                    href={`/products/${item.slug}`}
                    onClick={closeDrawer}
                    className="w-20 h-20 rounded-lg overflow-hidden bg-[#FAF1E4] border border-[#E8D9C8] shrink-0 block"
                  >
                    <EditorialImage
                      src={item.thumbnailUrl}
                      alt={item.name}
                      width={80}
                      height={80}
                      className="w-full h-full object-cover"
                    />
                  </Link>

                  <div className="flex-1 min-w-0 flex flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/products/${item.slug}`}
                        onClick={closeDrawer}
                        className="text-sm font-semibold text-[#362720] hover:text-[#9A5138] line-clamp-2"
                      >
                        {item.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeItem(item.productId, item.variantId)}
                        aria-label={`Xóa ${item.name} khỏi giỏ hàng`}
                        className="p-1.5 text-[#5F4B41] hover:text-[#A62B2B] rounded shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                      </button>
                    </div>

                    {item.variantName ? (
                      <p className="text-xs text-[#5F4B41] mt-0.5 truncate">
                        Phân loại: {item.variantName}
                      </p>
                    ) : null}

                    <div className="mt-auto pt-2 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center border border-[#D8C3AE] rounded-lg bg-[#FFFFFF] h-9">
                        <button
                          type="button"
                          disabled={item.quantity <= 1}
                          onClick={() =>
                            updateQuantity(item.productId, item.variantId, item.quantity - 1)
                          }
                          aria-label="Giảm số lượng"
                          className="w-9 h-full flex items-center justify-center disabled:opacity-40 cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                        </button>
                        <span className="px-2 text-xs font-semibold tabular-nums min-w-[28px] text-center">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={item.quantity >= cap}
                          onClick={() =>
                            updateQuantity(item.productId, item.variantId, item.quantity + 1)
                          }
                          aria-label="Tăng số lượng"
                          className="w-9 h-full flex items-center justify-center disabled:opacity-40 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                        </button>
                      </div>

                      <span className="text-sm font-bold text-[#362720] tabular-nums shrink-0">
                        {formatVnd(item.snapshotPrice * item.quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Sticky Footer */}
        {items.length > 0 ? (
          <div className="p-5 border-t border-[#E8D9C8] bg-[#FFFFFF] shrink-0 space-y-3">
            <div className="space-y-1.5 text-sm">
              <div className="flex items-center justify-between text-[#5F4B41]">
                <span>Tạm tính</span>
                <span className="font-semibold text-[#362720] tabular-nums">
                  {formatVnd(subtotal)}
                </span>
              </div>
              <div className="flex items-center justify-between text-[#5F4B41]">
                <span>Phí vận chuyển (ước tính)</span>
                <span className="font-semibold text-[#362720] tabular-nums">
                  {estimatedShipping === 0 ? "Miễn phí (0đ)" : formatVnd(estimatedShipping)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <Link
                href="/cart"
                onClick={closeDrawer}
                className="min-h-[44px] rounded-lg border border-[#362720] text-[#362720] hover:bg-[#FAF1E4] text-sm font-semibold flex items-center justify-center whitespace-nowrap px-3"
              >
                Xem giỏ hàng
              </Link>
              <Link
                href="/checkout?mode=cart"
                onClick={closeDrawer}
                className="min-h-[44px] rounded-lg bg-[#362720] text-[#FFF8EF] hover:bg-[#4A362C] text-sm font-semibold flex items-center justify-center whitespace-nowrap px-3"
              >
                Đặt hàng ngay
              </Link>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
