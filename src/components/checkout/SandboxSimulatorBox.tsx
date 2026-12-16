"use client";

import React, { useEffect, useState } from "react";
import { FlaskConical, RefreshCw } from "lucide-react";
import { ApiError, simulateSandboxPayment } from "@/lib/api-client";
import { getOrderToken } from "@/lib/order-token";
import { StatusBanner } from "@/components/ui/StatusBanner";

interface SandboxSimulatorBoxProps {
  orderCode: string;
  paymentCode: string;
  expectedAmount: number;
  orderToken?: string | null;
  disabled?: boolean;
  onSimulated: (outcome: "SUCCESS" | "FAIL" | "EXPIRE") => Promise<void>;
  onError?: (error: unknown) => Promise<void> | void;
}

function makeTxId(): string {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `SBX-TX-${Date.now().toString().slice(-6)}-${rand}`;
}

export function SandboxSimulatorBox({
  orderCode,
  paymentCode,
  expectedAmount,
  orderToken,
  disabled = false,
  onSimulated,
  onError,
}: SandboxSimulatorBoxProps) {
  const [transactionId, setTransactionId] = useState<string>(() => makeTxId());
  const [amountInput, setAmountInput] = useState<string>(String(expectedAmount));
  const [failureReason, setFailureReason] = useState<string>("Giao dịch bị từ chối trong Sandbox");
  const [loadingOutcome, setLoadingOutcome] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    tone: "success" | "error" | "warning";
    text: string;
  } | null>(null);

  useEffect(() => {
    setTransactionId(makeTxId());
    setAmountInput(String(expectedAmount));
  }, [paymentCode, expectedAmount]);

  const handleSimulate = async (outcome: "SUCCESS" | "FAIL" | "EXPIRE") => {
    if (disabled || loadingOutcome) return;

    const parsedAmount = Math.round(Number(amountInput));
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setFeedback({
        tone: "error",
        text: "Số tiền mô phỏng phải là số nguyên dương (VNĐ).",
      });
      return;
    }

    if (transactionId.trim().length < 6) {
      setFeedback({
        tone: "error",
        text: "Mã giao dịch mô phỏng (transactionId) phải có ít nhất 6 ký tự.",
      });
      return;
    }

    setLoadingOutcome(outcome);
    setFeedback(null);

    try {
      const resolvedToken = orderToken ?? getOrderToken(orderCode);
      await simulateSandboxPayment(
        {
          orderCode,
          paymentCode,
          transactionId: transactionId.trim(),
          amount: parsedAmount,
          outcome,
          failureReason: outcome === "FAIL" ? failureReason.trim() || undefined : undefined,
        },
        resolvedToken
      );

      setFeedback({
        tone: outcome === "SUCCESS" ? "success" : "warning",
        text:
          outcome === "SUCCESS"
            ? "Mô phỏng thanh toán thành công! Đang chuyển đến trang kết quả đơn hàng..."
            : outcome === "FAIL"
              ? "Đã mô phỏng trạng thái thanh toán thất bại (FAILED)."
              : "Đã mô phỏng trạng thái hết hạn thanh toán (EXPIRED).",
      });
      await onSimulated(outcome);
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : "Không thể thực hiện mô phỏng thanh toán Sandbox.";
      setFeedback({ tone: "error", text: msg });
      if (onError) {
        await Promise.resolve(onError(err)).catch(() => {});
      } else {
        // BUG-001 guard: NEVER call onSimulated("SUCCESS") when simulation failed
        await onSimulated("FAIL").catch(() => {});
      }
    } finally {
      setLoadingOutcome(null);
    }
  };

  return (
    <div className="rounded-2xl bg-[#FAF1E4] border-2 border-[#E9C47A] p-5 sm:p-6 space-y-4">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-lg bg-[#F5D78E] text-[#362720] flex items-center justify-center shrink-0">
          <FlaskConical className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
        </div>
        <div>
          <h2 className="font-sans text-base sm:text-lg font-bold text-[#362720]">
            Bảng Mô Phỏng Thanh Toán Sandbox (Dành cho kiểm thử)
          </h2>
          <p className="text-xs text-[#5F4B41] mt-1 leading-relaxed">
            Mở trang này hoặc quét mã QR không tự động xác nhận thanh toán. Vui lòng sử dụng công cụ bên dưới để kiểm thử các trạng thái.
          </p>
        </div>
      </div>

      <div className="space-y-3 text-sm">
        <div>
          <label htmlFor="sandbox-tx-id" className="block text-xs font-semibold text-[#362720] mb-1">
            Mã giao dịch ngân hàng (transactionId)
          </label>
          <div className="flex gap-2">
            <input
              id="sandbox-tx-id"
              type="text"
              value={transactionId}
              onChange={(e) => setTransactionId(e.target.value)}
              disabled={disabled}
              className="flex-1 min-w-0 h-11 rounded-lg bg-[#FFFFFF] border border-[#D8C3AE] px-3 text-sm tabular-nums"
            />
            <button
              type="button"
              disabled={disabled}
              onClick={() => setTransactionId(makeTxId())}
              aria-label="Tạo mã giao dịch mới"
              className="h-11 px-3 rounded-lg border border-[#362720] bg-[#FFFFFF] text-[#362720] hover:bg-[#FFF8EF] text-xs font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
              <span>Tạo mới</span>
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="sandbox-amount" className="block text-xs font-semibold text-[#362720] mb-1">
            Số tiền chuyển khoản (VNĐ — sửa khác tổng đơn để kiểm thử sai số tiền)
          </label>
          <input
            id="sandbox-amount"
            type="number"
            min={1}
            step={1000}
            value={amountInput}
            onChange={(e) => setAmountInput(e.target.value)}
            disabled={disabled}
            className="w-full h-11 rounded-lg bg-[#FFFFFF] border border-[#D8C3AE] px-3 text-sm tabular-nums"
          />
        </div>

        <div>
          <label htmlFor="sandbox-fail-reason" className="block text-xs font-semibold text-[#362720] mb-1">
            Lý do thất bại (áp dụng khi bấm Mô phỏng Thất bại)
          </label>
          <input
            id="sandbox-fail-reason"
            type="text"
            value={failureReason}
            onChange={(e) => setFailureReason(e.target.value)}
            disabled={disabled}
            className="w-full h-11 rounded-lg bg-[#FFFFFF] border border-[#D8C3AE] px-3 text-sm"
          />
        </div>
      </div>

      {feedback ? <StatusBanner tone={feedback.tone} message={feedback.text} /> : null}

      <div className="grid grid-cols-1 gap-2.5 pt-1">
        <button
          type="button"
          disabled={disabled || Boolean(loadingOutcome)}
          onClick={() => handleSimulate("SUCCESS")}
          className="min-h-[44px] px-4 rounded-lg bg-[#1E6B47] text-[#FFFFFF] hover:bg-[#175538] disabled:opacity-45 text-sm font-semibold cursor-pointer"
        >
          {loadingOutcome === "SUCCESS" ? "Đang xử lý..." : "Mô phỏng Thành công (PAID)"}
        </button>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={disabled || Boolean(loadingOutcome)}
            onClick={() => handleSimulate("FAIL")}
            className="min-h-[44px] px-3 rounded-lg border border-[#A62B2B] bg-[#FFFFFF] text-[#A62B2B] hover:bg-[#FCECEC] disabled:opacity-45 text-xs sm:text-sm font-semibold cursor-pointer"
          >
            {loadingOutcome === "FAIL" ? "Đang xử lý..." : "Mô phỏng Thất bại (FAIL)"}
          </button>

          <button
            type="button"
            disabled={disabled || Boolean(loadingOutcome)}
            onClick={() => handleSimulate("EXPIRE")}
            className="min-h-[44px] px-3 rounded-lg border border-[#8C530A] bg-[#FFFFFF] text-[#8C530A] hover:bg-[#FDF3DF] disabled:opacity-45 text-xs sm:text-sm font-semibold cursor-pointer"
          >
            {loadingOutcome === "EXPIRE" ? "Đang xử lý..." : "Mô phỏng Hết hạn (EXPIRE)"}
          </button>
        </div>
      </div>
    </div>
  );
}
