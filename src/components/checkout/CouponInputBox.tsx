"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Tag, X } from "lucide-react";
import { ApiError, fetchPublicCoupons, validateCouponCode } from "@/lib/api-client";
import { clearSelectedCouponCode, setSelectedCouponCode } from "@/lib/coupon-storage";
import { formatVnd } from "@/lib/formatters";
import type { PublicCouponItem } from "@/types/api";

export function CouponInputBox({
  subtotal,
  appliedCode,
  onApplyCode,
  onClearCode,
  serverCouponWarning,
}: {
  subtotal: number;
  appliedCode: string;
  onApplyCode: (code: string) => void;
  onClearCode: () => void;
  serverCouponWarning?: string | null;
}) {
  const [inputCode, setInputCode] = useState(appliedCode);
  const [publicCoupons, setPublicCoupons] = useState<PublicCouponItem[]>([]);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setInputCode(appliedCode);
  }, [appliedCode]);

  useEffect(() => {
    let active = true;
    fetchPublicCoupons()
      .then((res) => {
        if (active) setPublicCoupons((res.items ?? []).slice(0, 4));
      })
      .catch(() => {
        // Optional quick picks; manual code entry always remains available
      });
    return () => {
      active = false;
    };
  }, []);

  const applyTargetCode = async (rawCode: string) => {
    const clean = rawCode.trim().toUpperCase();
    if (!clean) {
      setError("Vui lòng nhập mã ưu đãi.");
      return;
    }
    setChecking(true);
    setError(null);
    try {
      await validateCouponCode(clean, Math.max(1, subtotal));
      setSelectedCouponCode(clean);
      onApplyCode(clean);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Mã ưu đãi không hợp lệ hoặc chưa đủ điều kiện."
      );
    } finally {
      setChecking(false);
    }
  };

  const handleClear = () => {
    setInputCode("");
    setError(null);
    clearSelectedCouponCode();
    onClearCode();
  };

  return (
    <div className="rounded-xl bg-[#FAF1E4] border border-[#E8D9C8] p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.06em] text-[#9A5138]">
          <Tag className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Mã ưu đãi / Voucher</span>
        </div>
        <Link href="/promotions" className="text-xs font-semibold text-[#362720] hover:text-[#9A5138] underline">
          Xem tất cả mã
        </Link>
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          value={inputCode}
          onChange={(e) => {
            setInputCode(e.target.value.toUpperCase());
            if (error) setError(null);
          }}
          placeholder="Nhập mã (VD: GLOW50K)"
          aria-label="Nhập mã giảm giá"
          className="flex-1 min-w-0 h-11 rounded-lg px-3 text-sm bg-[#FFFFFF] border border-[#D8C3AE] uppercase font-mono"
        />
        {appliedCode ? (
          <button
            type="button"
            onClick={handleClear}
            className="min-h-[44px] px-3.5 rounded-lg border border-[#A62B2B] text-[#A62B2B] hover:bg-[#FCECEC] text-xs font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Bỏ mã</span>
          </button>
        ) : (
          <button
            type="button"
            disabled={checking || subtotal <= 0}
            onClick={() => applyTargetCode(inputCode)}
            className="min-h-[44px] px-4 rounded-lg bg-[#362720] text-[#FFF8EF] hover:bg-[#4A362C] disabled:opacity-50 text-xs font-semibold shrink-0 cursor-pointer"
          >
            {checking ? "Kiểm tra..." : "Áp dụng"}
          </button>
        )}
      </div>

      {appliedCode && !serverCouponWarning && !error ? (
        <p className="text-xs text-[#1E6B47] font-semibold flex items-center gap-1.5">
          <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Đang áp dụng mã {appliedCode}</span>
        </p>
      ) : null}

      {error || serverCouponWarning ? (
        <p role="alert" className="text-xs text-[#A62B2B] font-medium">
          {error || serverCouponWarning}
        </p>
      ) : null}

      {publicCoupons.length > 0 ? (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {publicCoupons.map((c) => {
            const active = appliedCode === c.code;
            return (
              <button
                key={c.id}
                type="button"
                disabled={checking}
                onClick={() => applyTargetCode(c.code)}
                title={`${c.name} — Đơn từ ${formatVnd(c.minOrderAmount)}`}
                className={`min-h-[32px] px-2.5 rounded-md border text-[11px] font-mono font-semibold cursor-pointer transition-colors ${
                  active
                    ? "bg-[#362720] text-[#FFF8EF] border-[#362720]"
                    : "bg-[#FFFFFF] text-[#362720] border-[#D8C3AE] hover:bg-[#F5D78E]/50"
                }`}
              >
                {c.code}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
