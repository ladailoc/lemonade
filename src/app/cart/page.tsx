"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, Minus, Plus, ShoppingBag, Trash2, Truck } from "lucide-react";
import { useCart } from "@/store/cart-store";
import { useSiteConfig } from "@/store/site-config-context";
import { MAX_LINE_QUANTITY } from "@/store/buy-now-store";
import { ApiError, validateCart } from "@/lib/api-client";
import { getSelectedCouponCode } from "@/lib/coupon-storage";
import { computeShippingFee, formatVnd } from "@/lib/formatters";
import type { CartValidateResponse } from "@/types/api";
import { EditorialImage } from "@/components/ui/EditorialImage";
import { ColdStartNotice, StatusBanner } from "@/components/ui/StatusBanner";
import { CouponInputBox } from "@/components/checkout/CouponInputBox";
import { RecentlyViewedStrip } from "@/components/products/RecentlyViewedStrip";
import { RecommendedTogetherSection } from "@/components/products/RecommendedTogetherSection";

export default function CartPage() {
  const { items, isHydrated, updateQuantity, removeItem, syncFromValidated } = useCart();
  const siteConfig = useSiteConfig();

  const [validation, setValidation] = useState<CartValidateResponse | null>(null);
  const [validating, setValidating] = useState(false);
  const [isSlow, setIsSlow] = useState(false);
  const [valError, setValError] = useState<string | null>(null);
  const [couponCode, setCouponCode] = useState<string>(() => getSelectedCouponCode());

  const localSubtotal = items.reduce(
    (sum, item) => sum + item.snapshotPrice * item.quantity,
    0
  );
  const expectedShipping = computeShippingFee(
    localSubtotal,
    siteConfig.shipping.freeShipThreshold,
    siteConfig.shipping.standardFee
  );

  const runValidation = useCallback(async () => {
    if (!isHydrated || items.length === 0) {
      setValidation(null);
      setValError(null);
      return;
    }

    setValidating(true);
    setValError(null);
    setIsSlow(false);

    try {
      const res = await validateCart(
        items.map((item) => ({
          productId: item.productId,
          variantId: item.variantId,
          quantity: item.quantity,
          expectedUnitPrice: item.snapshotPrice,
        })),
        expectedShipping,
        () => setIsSlow(true),
        couponCode || undefined
      );
      setValidation(res);
      // Sync authoritative unit prices and available stock into client cart store
      syncFromValidated(
        res.items.map((v) => ({
          productId: v.productId,
          variantId: v.variantId,
          unitPrice: v.unitPrice,
          availableStock: v.availableStock,
          productName: v.productName,
          variantName: v.variantName,
          thumbnailUrl: v.thumbnailUrl,
        }))
      );
    } catch (err) {
      setValError(
        err instanceof ApiError
          ? err.message
          : "Không thể xác thực giá và tồn kho giỏ hàng lúc này."
      );
    } finally {
      setValidating(false);
      setIsSlow(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHydrated, items.length, couponCode, JSON.stringify(items.map((i) => [i.productId, i.variantId, i.quantity]))]);

  useEffect(() => {
    runValidation();
  }, [runValidation]);

  const displaySubtotal = validation ? validation.pricing.subtotal : localSubtotal;
  const displayShipping = validation ? validation.pricing.shippingFee : expectedShipping;
  const displayTotal = validation
    ? validation.pricing.totalAmount
    : localSubtotal + expectedShipping;
  const freeShipThreshold =
    validation?.pricing.freeShipThreshold ?? siteConfig.shipping.freeShipThreshold;
  const remainingForFreeShip = Math.max(0, freeShipThreshold - displaySubtotal);
  const canProceedCheckout =
    items.length > 0 && !validating && (!validation || validation.valid);

  if (!isHydrated) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-14">
        <div className="h-10 w-56 rounded bg-[#F3E6D6] animate-pulse mb-6" />
        <div className="h-64 w-full rounded-xl bg-[#F3E6D6] animate-pulse" />
      </div>
    );
  }

  return (
    <div className="bg-[#FFF8EF] text-[#362720] py-10 sm:py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
        <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-[#362720]">
          Giỏ hàng của bạn
        </h1>

        <ColdStartNotice visible={isSlow} />

        {items.length === 0 ? (
          <div className="mt-8 rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] p-10 sm:p-14 text-center flex flex-col items-center">
            <div className="w-16 h-16 rounded-full bg-[#FAF1E4] border border-[#E8D9C8] flex items-center justify-center mb-4">
              <ShoppingBag className="w-7 h-7 text-[#9A5138]" strokeWidth={1.5} aria-hidden="true" />
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#362720]">
              Giỏ hàng hiện đang trống
            </h2>
            <p className="text-sm sm:text-base text-[#5F4B41] mt-2 max-w-[44ch]">
              Hãy chọn những sản phẩm trang điểm phù hợp với phong cách hằng ngày của bạn.
            </p>
            <Link
              href="/products"
              className="mt-6 min-h-[48px] px-7 rounded-lg bg-[#362720] text-[#FFF8EF] hover:bg-[#4A362C] text-sm font-semibold inline-flex items-center gap-2 transition-colors"
            >
              <span>Tiếp tục mua sắm</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left 8 Cols: Items & Notices */}
            <div className="lg:col-span-8 space-y-4">
              {/* Freeship Bar */}
              <div className="rounded-xl bg-[#FAF1E4] border border-[#E8D9C8] p-4">
                <div className="flex items-center gap-2.5 text-sm font-medium">
                  <Truck className="w-5 h-5 text-[#9A5138] shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  {remainingForFreeShip > 0 ? (
                    <span>
                      Mua thêm{" "}
                      <strong className="text-[#9A5138] tabular-nums">
                        {formatVnd(remainingForFreeShip)}
                      </strong>{" "}
                      để được miễn phí vận chuyển (đơn từ {formatVnd(freeShipThreshold)}).
                    </span>
                  ) : (
                    <span className="text-[#1E6B47] font-semibold">
                      Đơn hàng của bạn đủ điều kiện Miễn phí vận chuyển (0đ)!
                    </span>
                  )}
                </div>
              </div>

              {valError ? (
                <StatusBanner tone="error" message={valError} onRetry={runValidation} />
              ) : null}

              {validation?.hasChanges ? (
                <StatusBanner
                  tone="warning"
                  title="Thông tin giá hoặc vận chuyển vừa được cập nhật"
                  message={
                    validation.warnings.length > 0
                      ? validation.warnings.join(" ")
                      : "Đơn giá hoặc phí vận chuyển đã được đồng bộ theo dữ liệu mới nhất từ hệ thống."
                  }
                />
              ) : null}

              {validation && !validation.valid ? (
                <StatusBanner
                  tone="error"
                  title="Giỏ hàng có sản phẩm cần điều chỉnh"
                  message="Vui lòng xóa hoặc giảm số lượng các sản phẩm hết hàng / không còn kinh doanh trước khi đặt hàng."
                />
              ) : null}

              <div className="rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] divide-y divide-[#E8D9C8]">
                {items.map((item) => {
                  const validated = validation?.items.find(
                    (v) =>
                      v.productId === item.productId &&
                      (v.variantId ?? null) === (item.variantId ?? null)
                  );
                  const unitPrice = validated ? validated.unitPrice : item.snapshotPrice;
                  const maxStock = validated ? validated.availableStock : item.maxStock;
                  const cap = Math.max(1, Math.min(MAX_LINE_QUANTITY, maxStock || MAX_LINE_QUANTITY));
                  const lineStatus = validated?.status ?? "OK";
                  const hasIssue = lineStatus !== "OK" && lineStatus !== "PRICE_CHANGED";

                  return (
                    <div
                      key={`${item.productId}-${item.variantId ?? "default"}`}
                      className={`p-4 sm:p-5 flex flex-col sm:flex-row gap-4 ${
                        hasIssue ? "bg-[#FCECEC]/40" : ""
                      }`}
                    >
                      <Link
                        href={`/products/${item.slug}`}
                        className="w-24 h-28 rounded-xl overflow-hidden bg-[#FAF1E4] border border-[#E8D9C8] shrink-0 block"
                      >
                        <EditorialImage
                          src={item.thumbnailUrl}
                          alt={item.name}
                          width={120}
                          height={140}
                          className="w-full h-full object-cover"
                        />
                      </Link>

                      <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <Link
                              href={`/products/${item.slug}`}
                              className="font-display text-xl font-semibold text-[#362720] hover:text-[#9A5138] line-clamp-2"
                            >
                              {item.name}
                            </Link>
                            {item.variantName ? (
                              <p className="text-sm text-[#5F4B41] mt-0.5">
                                Phân loại: {item.variantName}
                              </p>
                            ) : null}
                            <p className="text-sm font-semibold text-[#362720] tabular-nums mt-1">
                              Đơn giá: {formatVnd(unitPrice)}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeItem(item.productId, item.variantId)}
                            aria-label={`Xóa ${item.name} khỏi giỏ hàng`}
                            className="p-2 text-[#5F4B41] hover:text-[#A62B2B] rounded-lg shrink-0 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                          </button>
                        </div>

                        {lineStatus !== "OK" ? (
                          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8C530A] bg-[#FDF3DF] border border-[#E9C47A] rounded-md px-2.5 py-1 w-fit">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>
                              {lineStatus === "PRICE_CHANGED"
                                ? "Giá sản phẩm vừa được cập nhật"
                                : lineStatus === "INSUFFICIENT_STOCK"
                                  ? `Chỉ còn ${maxStock} sản phẩm trong kho`
                                  : lineStatus === "OUT_OF_STOCK"
                                    ? "Sản phẩm hiện đã hết hàng"
                                    : "Sản phẩm hiện ngừng kinh doanh"}
                            </span>
                          </div>
                        ) : null}

                        <div className="flex items-center justify-between gap-4 flex-wrap">
                          <div className="inline-flex items-center border border-[#D8C3AE] rounded-lg bg-[#FFF8EF] h-11">
                            <button
                              type="button"
                              disabled={item.quantity <= 1}
                              onClick={() =>
                                updateQuantity(item.productId, item.variantId, item.quantity - 1)
                              }
                              aria-label="Giảm số lượng"
                              className="w-11 h-full flex items-center justify-center disabled:opacity-40 cursor-pointer"
                            >
                              <Minus className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                            </button>
                            <span className="px-3 text-sm font-semibold tabular-nums min-w-[36px] text-center">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              disabled={item.quantity >= cap}
                              onClick={() =>
                                updateQuantity(item.productId, item.variantId, item.quantity + 1)
                              }
                              aria-label="Tăng số lượng"
                              className="w-11 h-full flex items-center justify-center disabled:opacity-40 cursor-pointer"
                            >
                              <Plus className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                            </button>
                          </div>

                          <p className="text-base sm:text-lg font-bold text-[#362720] tabular-nums">
                            {formatVnd(unitPrice * item.quantity)}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right 4 Cols: Order Summary */}
            <aside className="lg:col-span-4">
              <div className="rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] p-6 space-y-5 lg:sticky lg:top-24 shadow-[0_2px_8px_rgba(54,39,32,0.06)]">
                <h2 className="font-display text-2xl font-semibold text-[#362720]">
                  Tóm tắt đơn hàng
                </h2>

                <CouponInputBox
                  subtotal={localSubtotal}
                  appliedCode={couponCode}
                  onApplyCode={(code) => setCouponCode(code)}
                  onClearCode={() => setCouponCode("")}
                  serverCouponWarning={
                    validation?.coupon && !validation.coupon.valid ? validation.coupon.reason : null
                  }
                />

                <div className="space-y-3 text-sm border-y border-[#E8D9C8] py-4">
                  <div className="flex items-center justify-between text-[#5F4B41]">
                    <span>Tạm tính</span>
                    <span className="font-semibold text-[#362720] tabular-nums">
                      {formatVnd(displaySubtotal)}
                    </span>
                  </div>
                  {(validation?.pricing.productDiscountAmount ?? 0) > 0 ? (
                    <div className="flex items-center justify-between text-[#1E6B47]">
                      <span>Giảm giá sản phẩm</span>
                      <span className="font-semibold tabular-nums">
                        -{formatVnd(validation?.pricing.productDiscountAmount ?? 0)}
                      </span>
                    </div>
                  ) : null}
                  <div className="flex items-center justify-between text-[#5F4B41]">
                    <span>Phí vận chuyển</span>
                    <span className="font-semibold text-[#362720] tabular-nums">
                      {displayShipping === 0 ? "Miễn phí (0đ)" : formatVnd(displayShipping)}
                    </span>
                  </div>
                  {(validation?.pricing.shippingDiscountAmount ?? 0) > 0 ? (
                    <div className="flex items-center justify-between text-[#1E6B47]">
                      <span>Giảm phí vận chuyển</span>
                      <span className="font-semibold tabular-nums">
                        -{formatVnd(validation?.pricing.shippingDiscountAmount ?? 0)}
                      </span>
                    </div>
                  ) : null}
                </div>

                <div className="flex items-baseline justify-between">
                  <span className="text-base font-semibold text-[#362720]">Tổng cộng</span>
                  <span className="text-2xl font-bold text-[#362720] tabular-nums">
                    {formatVnd(displayTotal)}
                  </span>
                </div>

                {canProceedCheckout ? (
                  <Link
                    href="/checkout?mode=cart"
                    className="w-full min-h-[52px] rounded-lg bg-[#362720] text-[#FFF8EF] hover:bg-[#4A362C] text-sm sm:text-base font-semibold flex items-center justify-center gap-2 transition-colors"
                  >
                    <span>Tiến hành đặt hàng</span>
                    <ArrowRight className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
                  </Link>
                ) : (
                  <button
                    type="button"
                    disabled
                    className="w-full min-h-[52px] rounded-lg bg-[#362720] text-[#FFF8EF] opacity-45 cursor-not-allowed text-sm sm:text-base font-semibold flex items-center justify-center"
                  >
                    {validating ? "Đang kiểm tra giỏ hàng..." : "Vui lòng kiểm tra lại giỏ hàng"}
                  </button>
                )}

                <Link
                  href="/products"
                  className="block text-center text-sm font-medium text-[#5F4B41] hover:text-[#9A5138] underline underline-offset-4"
                >
                  Tiếp tục mua sắm
                </Link>
              </div>
            </aside>
          </div>
        )}

        {items.length > 0 ? (
          <RecommendedTogetherSection
            title="Gợi ý kết hợp thêm cho giỏ hàng"
            cartProductIds={items.map((i) => i.productId)}
          />
        ) : null}

        <RecentlyViewedStrip />
      </div>
    </div>
  );
}
