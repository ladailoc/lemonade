"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Copy, Sparkles, Tag, Ticket, Truck, UserCheck } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { fetchPublicCoupons } from "@/lib/api-client";
import { setSelectedCouponCode } from "@/lib/coupon-storage";
import { formatViDate, formatVnd } from "@/lib/formatters";
import type { DiscountType, PublicCouponItem } from "@/types/api";
import { ColdStartNotice, StatusBanner } from "@/components/ui/StatusBanner";

type FilterKind = "ALL" | DiscountType | "MEMBER";

export function PromotionsClient() {
  const { user } = useAuth();
  const [coupons, setCoupons] = useState<PublicCouponItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSlow, setIsSlow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterKind>("ALL");
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const loadCoupons = useCallback(async () => {
    setLoading(true);
    setError(null);
    setIsSlow(false);
    try {
      const res = await fetchPublicCoupons(() => setIsSlow(true));
      setCoupons(res.items ?? []);
    } catch {
      setError("Không thể tải danh sách mã ưu đãi lúc này. Vui lòng thử lại.");
    } finally {
      setLoading(false);
      setIsSlow(false);
    }
  }, []);

  useEffect(() => {
    loadCoupons();
  }, [loadCoupons, user?.id]);

  const filteredCoupons = useMemo(() => {
    if (filter === "ALL") return coupons;
    if (filter === "MEMBER") return coupons.filter((c) => c.memberOnly || c.firstOrderOnly);
    return coupons.filter((c) => c.discountType === filter);
  }, [coupons, filter]);

  const handleCopy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // Fallback gracefully if clipboard API unavailable
    }
    setSelectedCouponCode(code);
    setCopiedCode(code);
    setTimeout(() => {
      setCopiedCode((prev) => (prev === code ? null : prev));
    }, 2500);
  };

  return (
    <div className="bg-[#FFF8EF] text-[#362720]">
      {/* Editorial Hero */}
      <section className="bg-gradient-to-br from-[#F5D78E]/60 via-[#FAF1E4] to-[#F5B8A6]/45 border-b border-[#E8D9C8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-12 sm:py-16 lg:py-20">
          <div className="max-w-3xl space-y-4">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#362720] text-[#FFF8EF] px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.08em]">
              <Sparkles className="w-3.5 h-3.5 text-[#F5D78E]" aria-hidden="true" />
              <span>Trung Tâm Ưu Đãi LEMONADE.</span>
            </span>
            <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#362720] leading-[1.12]">
              Chọn mã ưu đãi, hoàn thiện chu trình rạng rỡ mỗi ngày
            </h1>
            <p className="text-sm sm:text-base text-[#5F4B41] leading-relaxed max-w-[60ch]">
              Tổng hợp các mã giảm giá trực tiếp, ưu đãi thành viên và hỗ trợ phí vận chuyển đang còn hiệu lực trên hệ thống. Mỗi đơn hàng áp dụng tối đa 01 mã và được kiểm tra điều kiện trực tiếp tại bước thanh toán.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/products"
                className="min-h-[44px] px-6 rounded-lg bg-[#362720] text-[#FFF8EF] hover:bg-[#4A362C] text-sm font-semibold inline-flex items-center gap-2 transition-colors"
              >
                <span>Mua sắm ngay</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              </Link>
              <Link
                href="/cart"
                className="min-h-[44px] px-6 rounded-lg border border-[#362720] text-[#362720] hover:bg-[#FFFFFF]/80 text-sm font-semibold inline-flex items-center justify-center transition-colors"
              >
                Xem giỏ hàng
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-14 space-y-8">
        <ColdStartNotice visible={isSlow} />

        {/* Filter Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Lọc loại voucher">
          {(
            [
              { id: "ALL", label: "Tất cả ưu đãi" },
              { id: "PERCENT", label: "Giảm theo %" },
              { id: "FIXED", label: "Giảm tiền mặt" },
              { id: "SHIPPING", label: "Hỗ trợ phí ship" },
              { id: "MEMBER", label: "Dành cho Thành viên" },
            ] as Array<{ id: FilterKind; label: string }>
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(tab.id)}
                className={`min-h-[44px] px-4 rounded-full border text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? "bg-[#362720] text-[#FFF8EF] border-[#362720]"
                    : "bg-[#FFFFFF] text-[#362720] border-[#E8D9C8] hover:bg-[#FAF1E4]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {error ? <StatusBanner tone="error" message={error} onRetry={loadCoupons} /> : null}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-52 rounded-2xl bg-[#F3E6D6] animate-pulse border border-[#E8D9C8]" />
            ))}
          </div>
        ) : filteredCoupons.length === 0 ? (
          <div className="rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] p-10 text-center space-y-3">
            <Ticket className="w-8 h-8 text-[#9A5138] mx-auto" strokeWidth={1.5} aria-hidden="true" />
            <h2 className="font-display text-2xl font-semibold text-[#362720]">
              Hiện chưa có ưu đãi phù hợp bộ lọc này
            </h2>
            <p className="text-sm text-[#5F4B41]">
              Hãy chọn mục &ldquo;Tất cả ưu đãi&rdquo; hoặc quay lại khám phá sản phẩm mới.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredCoupons.map((coupon) => {
              const isShipping = coupon.discountType === "SHIPPING";
              const headline =
                coupon.discountType === "PERCENT"
                  ? `Giảm ${coupon.discountValue}%`
                  : isShipping
                    ? `Miễn phí ship ${formatVnd(coupon.discountValue)}`
                    : `Giảm ${formatVnd(coupon.discountValue)}`;
              const isCopied = copiedCode === coupon.code;
              const requiresLogin = (coupon.memberOnly || coupon.firstOrderOnly) && !user;

              return (
                <article
                  key={coupon.id}
                  className="rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] shadow-[0_2px_8px_rgba(54,39,32,0.06)] overflow-hidden flex flex-col sm:flex-row"
                >
                  {/* Ticket Stub Left */}
                  <div
                    className={`sm:w-44 p-5 flex flex-col justify-between gap-3 border-b sm:border-b-0 sm:border-r border-dashed border-[#D8C3AE] shrink-0 ${
                      isShipping
                        ? "bg-[#EAF5EE]"
                        : coupon.memberOnly
                          ? "bg-[#FDF3DF]"
                          : "bg-[#FAF1E4]"
                    }`}
                  >
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.06em] text-[#9A5138]">
                      {isShipping ? (
                        <Truck className="w-4 h-4" aria-hidden="true" />
                      ) : coupon.memberOnly ? (
                        <UserCheck className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Tag className="w-4 h-4" aria-hidden="true" />
                      )}
                      <span>
                        {isShipping
                          ? "Vận chuyển"
                          : coupon.memberOnly
                            ? "Thành viên"
                            : "Toàn shop"}
                      </span>
                    </div>

                    <div>
                      <p className="font-display text-2xl sm:text-3xl font-bold text-[#362720] leading-tight">
                        {headline}
                      </p>
                      {coupon.maxDiscountAmount ? (
                        <p className="text-xs text-[#5F4B41] mt-1">
                          Tối đa {formatVnd(coupon.maxDiscountAmount)}
                        </p>
                      ) : null}
                    </div>

                    <div className="rounded-lg bg-[#FFFFFF] border border-[#D8C3AE] px-2.5 py-1.5 text-center font-mono text-xs font-bold tracking-wider text-[#362720]">
                      {coupon.code}
                    </div>
                  </div>

                  {/* Ticket Body Right */}
                  <div className="flex-1 p-5 flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {coupon.firstOrderOnly ? (
                          <span className="rounded-full bg-[#F5B8A6]/40 text-[#362720] px-2.5 py-0.5 text-[11px] font-semibold">
                            Đơn đầu tiên
                          </span>
                        ) : null}
                        {coupon.memberOnly && !coupon.firstOrderOnly ? (
                          <span className="rounded-full bg-[#F5D78E]/70 text-[#362720] px-2.5 py-0.5 text-[11px] font-semibold">
                            Cần đăng nhập
                          </span>
                        ) : null}
                        <span className="rounded-full bg-[#FAF1E4] text-[#5F4B41] px-2.5 py-0.5 text-[11px] font-medium tabular-nums">
                          Còn {coupon.remainingCount} lượt
                        </span>
                      </div>

                      <h2 className="font-display text-xl font-bold text-[#362720]">
                        {coupon.name}
                      </h2>
                      {coupon.description ? (
                        <p className="text-xs sm:text-sm text-[#5F4B41] leading-relaxed">
                          {coupon.description}
                        </p>
                      ) : null}
                      <p className="text-xs text-[#5F4B41] pt-1">
                        Đơn tối thiểu:{" "}
                        <strong className="text-[#362720] tabular-nums">
                          {formatVnd(coupon.minOrderAmount)}
                        </strong>{" "}
                        • HSD: <strong>{formatViDate(coupon.expiresAt)}</strong>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-[#E8D9C8]">
                      <button
                        type="button"
                        onClick={() => handleCopy(coupon.code)}
                        className="min-h-[44px] px-4 rounded-lg border border-[#362720] text-[#362720] hover:bg-[#FAF1E4] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-4 h-4 text-[#1E6B47]" aria-hidden="true" />
                            <span>Đã chép mã</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-4 h-4" aria-hidden="true" />
                            <span>Sao chép mã</span>
                          </>
                        )}
                      </button>

                      {requiresLogin ? (
                        <Link
                          href={`/login?redirect=${encodeURIComponent("/promotions")}`}
                          onClick={() => setSelectedCouponCode(coupon.code)}
                          className="min-h-[44px] px-4 rounded-lg bg-[#9A5138] text-[#FFF8EF] hover:bg-[#7D402B] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5"
                        >
                          <span>Đăng nhập để dùng</span>
                        </Link>
                      ) : (
                        <Link
                          href="/cart"
                          onClick={() => setSelectedCouponCode(coupon.code)}
                          className="min-h-[44px] px-4 rounded-lg bg-[#362720] text-[#FFF8EF] hover:bg-[#4A362C] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5"
                        >
                          <span>Áp dụng vào giỏ</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </Link>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Terms & Guide */}
        <section className="rounded-2xl bg-[#FAF1E4] border border-[#E8D9C8] p-6 sm:p-8 space-y-3">
          <h2 className="font-display text-2xl font-bold text-[#362720]">
            Lưu ý áp dụng mã ưu đãi
          </h2>
          <ul className="text-sm text-[#5F4B41] space-y-1.5 list-disc pl-5">
            <li>Mỗi đơn hàng được áp dụng tối đa <strong>01 mã giảm giá</strong> hoặc mã hỗ trợ vận chuyển.</li>
            <li>Giá trị giảm và điều kiện hợp lệ (hạn dùng, lượt sử dụng, đơn tối thiểu) được hệ thống kiểm tra và tính toán trực tiếp ở máy chủ khi xác nhận đặt hàng.</li>
            <li>Mã dành riêng cho thành viên hoặc đơn đầu tiên yêu cầu đăng nhập tài khoản trước khi áp dụng.</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
