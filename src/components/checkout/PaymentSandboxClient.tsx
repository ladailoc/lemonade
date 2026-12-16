"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Copy,
  RefreshCw,
} from "lucide-react";
import {
  ApiError,
  cancelOrder,
  fetchOrderByCode,
  retryOrderPayment,
} from "@/lib/api-client";
import { formatCountdown, formatVnd } from "@/lib/formatters";
import { getOrderToken, removeOrderToken } from "@/lib/order-token";
import { useSiteConfig } from "@/store/site-config-context";
import type { OrderDetailResponse } from "@/types/api";
import { ColdStartNotice, StatusBanner } from "@/components/ui/StatusBanner";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/checkout/OrderStatusBadges";
import { PhoneVerificationGate } from "@/components/checkout/PhoneVerificationGate";
import { CancelOrderModal } from "@/components/checkout/CancelOrderModal";
import { SandboxSimulatorBox } from "@/components/checkout/SandboxSimulatorBox";

export function PaymentSandboxClient({ orderCode }: { orderCode: string }) {
  const router = useRouter();
  const siteConfig = useSiteConfig();

  const [token, setToken] = useState<string | null>(null);
  const [tokenChecked, setTokenChecked] = useState(false);
  const [needsVerification, setNeedsVerification] = useState(false);

  const [data, setData] = useState<OrderDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSlow, setIsSlow] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [clockOffsetMs, setClockOffsetMs] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(0);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const [retrying, setRetrying] = useState(false);
  const [retryError, setRetryError] = useState<string | null>(null);

  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  useEffect(() => {
    const stored = getOrderToken(orderCode);
    setToken(stored);
    setNeedsVerification(!stored);
    setTokenChecked(true);
  }, [orderCode]);

  const loadOrder = useCallback(
    async (activeToken: string, options: { silent?: boolean } = {}) => {
      if (!options.silent) {
        setLoading(true);
      }
      setError(null);
      setIsSlow(false);

      try {
        const res = await fetchOrderByCode(orderCode, activeToken, () => setIsSlow(true));
        setData(res);

        const serverMs = Date.parse(res.serverTime);
        if (!Number.isNaN(serverMs)) {
          setClockOffsetMs(serverMs - Date.now());
        }

        if (res.currentPaymentAttempt?.expiresAt) {
          const expMs = Date.parse(res.currentPaymentAttempt.expiresAt);
          const nowServerMs = Number.isNaN(serverMs) ? Date.now() : serverMs;
          setRemainingSeconds(Math.max(0, Math.floor((expMs - nowServerMs) / 1000)));
        }

        if (res.order.paymentStatus === "PAID") {
          router.replace(`/order-result/${encodeURIComponent(orderCode)}`);
        }
      } catch (err) {
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
          removeOrderToken(orderCode);
          setToken(null);
          setNeedsVerification(true);
        } else {
          setError(
            err instanceof ApiError
              ? err.message
              : "Không thể tải thông tin thanh toán đơn hàng."
          );
        }
      } finally {
        setLoading(false);
        setIsSlow(false);
      }
    },
    [orderCode, router]
  );

  useEffect(() => {
    if (!tokenChecked) return;
    if (token) {
      loadOrder(token);
    } else {
      setLoading(false);
    }
  }, [tokenChecked, token, loadOrder]);

  // Countdown tick synced to serverTime
  const currentAttempt = data?.currentPaymentAttempt;
  const isPendingBank =
    data?.order.paymentMethod === "BANK_TRANSFER" &&
    data?.order.orderStatus === "PENDING_PAYMENT" &&
    data?.order.paymentStatus === "PENDING" &&
    currentAttempt?.status === "PENDING";

  useEffect(() => {
    if (!isPendingBank || !currentAttempt?.expiresAt) return;
    const expiresMs = Date.parse(currentAttempt.expiresAt);
    if (Number.isNaN(expiresMs)) return;

    const timer = setInterval(() => {
      const serverNow = Date.now() + clockOffsetMs;
      const secs = Math.max(0, Math.floor((expiresMs - serverNow) / 1000));
      setRemainingSeconds(secs);
      if (secs === 0 && token) {
        clearInterval(timer);
        loadOrder(token);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [isPendingBank, currentAttempt?.expiresAt, clockOffsetMs, token, loadOrder]);

  const copyText = async (label: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(label);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleRetryPayment = async () => {
    if (!token || retrying) return;
    setRetrying(true);
    setRetryError(null);
    try {
      await retryOrderPayment(orderCode, token);
      await loadOrder(token);
    } catch (err) {
      setRetryError(
        err instanceof ApiError
          ? err.message
          : "Không thể tạo lượt thanh toán mới lúc này."
      );
    } finally {
      setRetrying(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!token || cancelling) return;
    setCancelling(true);
    setCancelError(null);
    try {
      await cancelOrder(orderCode, token, "Khách hàng hủy đơn tại trang thanh toán");
      setCancelModalOpen(false);
      router.push(`/order-result/${encodeURIComponent(orderCode)}`);
    } catch (err) {
      setCancelError(
        err instanceof ApiError ? err.message : "Không thể hủy đơn hàng lúc này."
      );
      setCancelModalOpen(false);
    } finally {
      setCancelling(false);
    }
  };

  if (!tokenChecked || loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-10 py-14">
        <ColdStartNotice visible={isSlow} />
        <div className="h-12 w-72 rounded bg-[#F3E6D6] animate-pulse mb-6" />
        <div className="h-80 w-full rounded-2xl bg-[#F3E6D6] animate-pulse" />
      </div>
    );
  }

  if (needsVerification || !token) {
    return (
      <PhoneVerificationGate
        orderCode={orderCode}
        onVerified={(newToken) => {
          setToken(newToken);
          setNeedsVerification(false);
        }}
      />
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-14">
        <StatusBanner
          tone="error"
          message={error || "Không tìm thấy dữ liệu đơn hàng."}
          onRetry={() => loadOrder(token)}
        />
      </div>
    );
  }

  const { order } = data;
  const canCancel =
    (order.orderStatus === "PENDING_PAYMENT" && order.paymentStatus !== "PAID") ||
    (order.orderStatus === "PLACED" &&
      order.paymentMethod === "COD" &&
      order.paymentStatus === "UNPAID");

  const canRetry =
    order.orderStatus === "PENDING_PAYMENT" &&
    order.paymentMethod === "BANK_TRANSFER" &&
    (order.paymentStatus === "FAILED" || order.paymentStatus === "EXPIRED");

  // State B: COD Order Confirmation
  if (order.paymentMethod === "COD") {
    return (
      <div className="bg-[#FFF8EF] text-[#362720] py-12 sm:py-16 px-4">
        <div className="max-w-2xl mx-auto rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] p-6 sm:p-10 space-y-6 shadow-[0_2px_8px_rgba(54,39,32,0.06)]">
          <div className="flex items-start gap-3">
            <div className="w-12 h-12 rounded-full bg-[#EAF5EE] border border-[#A9D7BF] text-[#1E6B47] flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-6 h-6" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#362720]">
                Đặt hàng thành công (COD)
              </h1>
              <p className="text-sm text-[#5F4B41] mt-1">
                Mã đơn hàng:{" "}
                <strong className="text-[#362720] break-anywhere">{order.orderCode}</strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <OrderStatusBadge status={order.orderStatus} />
            <PaymentStatusBadge status={order.paymentStatus} />
          </div>

          <div className="rounded-xl bg-[#FAF1E4] border border-[#E8D9C8] p-4 space-y-2 text-sm">
            <p>
              <strong>Người nhận:</strong> {order.customerName} ({order.customerPhone})
            </p>
            <p className="break-anywhere">
              <strong>Địa chỉ:</strong> {order.addressDetail}, {order.province}
            </p>
            <p>
              <strong>Số tiền thanh toán khi nhận hàng:</strong>{" "}
              <strong className="text-lg text-[#9A5138] tabular-nums">
                {formatVnd(order.totalAmount)}
              </strong>
            </p>
          </div>

          {cancelError ? <StatusBanner tone="error" message={cancelError} /> : null}

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Link
              href={`/order-result/${encodeURIComponent(order.orderCode)}`}
              className="flex-1 min-h-[48px] px-5 rounded-lg bg-[#362720] text-[#FFF8EF] hover:bg-[#4A362C] text-sm font-semibold flex items-center justify-center gap-2"
            >
              <span>Xem trang kết quả đơn hàng</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            </Link>
            {canCancel ? (
              <button
                type="button"
                onClick={() => setCancelModalOpen(true)}
                className="min-h-[48px] px-5 rounded-lg border border-[#A62B2B] text-[#A62B2B] hover:bg-[#FCECEC] text-sm font-semibold cursor-pointer"
              >
                Hủy đơn hàng
              </button>
            ) : null}
          </div>
        </div>

        <CancelOrderModal
          open={cancelModalOpen}
          orderCode={order.orderCode}
          cancelling={cancelling}
          onConfirm={handleConfirmCancel}
          onClose={() => setCancelModalOpen(false)}
        />
      </div>
    );
  }

  // State C & D: BANK_TRANSFER Sandbox
  const qrPayload = currentAttempt
    ? `LEMONADE|${order.orderCode}|${currentAttempt.paymentCode}|${currentAttempt.amount}`
    : `LEMONADE|${order.orderCode}|${order.totalAmount}`;

  return (
    <div className="bg-[#FFF8EF] text-[#362720] py-8 sm:py-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 space-y-6">
        {/* Mandatory Sandbox Warning Banner */}
        <div
          role="status"
          className="rounded-xl bg-[#FDF3DF] border-2 border-[#E9C47A] text-[#8C530A] px-4 py-3.5 flex items-center gap-3 text-sm font-bold"
        >
          <AlertTriangle className="w-5 h-5 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>{siteConfig.payment.sandboxBanner}</span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#362720]">
              Thanh toán chuyển khoản QR
            </h1>
            <p className="text-sm text-[#5F4B41] mt-1">
              Mã đơn hàng:{" "}
              <strong className="text-[#362720] break-anywhere">{order.orderCode}</strong>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <OrderStatusBadge status={order.orderStatus} />
            <PaymentStatusBadge status={order.paymentStatus} />
          </div>
        </div>

        {cancelError ? <StatusBanner tone="error" message={cancelError} /> : null}
        {retryError ? <StatusBanner tone="error" message={retryError} /> : null}

        {/* State D: FAILED or EXPIRED Alert + Retry */}
        {(order.paymentStatus === "FAILED" || order.paymentStatus === "EXPIRED") && (
          <div className="rounded-2xl bg-[#FCECEC] border border-[#E8ACAC] p-5 sm:p-6 space-y-4 text-[#A62B2B]">
            <div className="space-y-1">
              <h2 className="font-display text-2xl font-bold">
                {order.paymentStatus === "EXPIRED"
                  ? "Phiên thanh toán đã hết hạn"
                  : "Thanh toán chưa thành công"}
              </h2>
              <p className="text-sm leading-relaxed">
                {order.paymentStatus === "EXPIRED"
                  ? "Thời hạn giữ tồn kho 15 phút cho phiên thanh toán này đã kết thúc và tồn kho đã được hoàn trả."
                  : currentAttempt?.failureReason ||
                    "Giao dịch chuyển khoản không khớp số tiền hoặc bị từ chối trong Sandbox."}
              </p>
            </div>

            {canRetry ? (
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={retrying}
                  onClick={handleRetryPayment}
                  className="min-h-[44px] px-5 rounded-lg bg-[#362720] text-[#FFF8EF] hover:bg-[#4A362C] disabled:opacity-50 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                  <span>{retrying ? "Đang tạo mã mới..." : "Thử thanh toán lại"}</span>
                </button>
                <Link
                  href="/products"
                  className="min-h-[44px] px-5 rounded-lg border border-[#362720] text-[#362720] bg-[#FFFFFF] text-sm font-semibold inline-flex items-center"
                >
                  Xem sản phẩm khác
                </Link>
              </div>
            ) : null}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Panel: QR & Payment Instruction */}
          <div className="lg:col-span-7 rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] p-6 sm:p-8 space-y-6 shadow-[0_2px_8px_rgba(54,39,32,0.06)]">
            {isPendingBank && currentAttempt ? (
              <>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E8D9C8]">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-[#5F4B41] font-semibold">
                      Lượt thanh toán #{currentAttempt.attemptNumber}
                    </p>
                    <p className="text-sm font-semibold text-[#362720] mt-0.5 break-anywhere">
                      Mã thanh toán: {currentAttempt.paymentCode}
                    </p>
                  </div>
                  <div
                    aria-live="polite"
                    className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-bold tabular-nums border ${
                      remainingSeconds <= 180
                        ? "bg-[#FCECEC] text-[#A62B2B] border-[#E8ACAC]"
                        : "bg-[#FDF3DF] text-[#8C530A] border-[#E9C47A]"
                    }`}
                  >
                    <Clock className="w-4 h-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                    <span>Còn lại: {formatCountdown(remainingSeconds)}</span>
                  </div>
                </div>

                <div className="flex flex-col items-center text-center py-2">
                  <div className="p-4 rounded-2xl bg-[#FFFFFF] border-2 border-[#E8D9C8] shadow-sm">
                    <QRCodeSVG
                      value={qrPayload}
                      size={200}
                      level="M"
                      includeMargin={false}
                      title={`Mã QR thanh toán đơn hàng ${order.orderCode}`}
                    />
                  </div>
                  <p className="mt-3 text-xs text-[#5F4B41] max-w-[38ch]">
                    Đây là mã QR phục vụ kiểm thử Sandbox, không kết nối tới tài khoản ngân hàng thật.
                  </p>
                </div>

                <div className="rounded-xl bg-[#FAF1E4] border border-[#E8D9C8] divide-y divide-[#E8D9C8] text-sm">
                  <div className="p-3.5 flex items-center justify-between gap-2">
                    <span className="text-[#5F4B41]">Số tiền cần thanh toán</span>
                    <strong className="text-lg font-bold text-[#9A5138] tabular-nums">
                      {formatVnd(currentAttempt.amount)}
                    </strong>
                  </div>
                  <div className="p-3.5 flex items-center justify-between gap-2">
                    <span className="text-[#5F4B41]">Nội dung chuyển khoản</span>
                    <button
                      type="button"
                      onClick={() => copyText("paymentCode", currentAttempt.paymentCode)}
                      className="inline-flex items-center gap-1.5 font-semibold text-[#362720] hover:text-[#9A5138] cursor-pointer break-anywhere"
                    >
                      <span>{currentAttempt.paymentCode}</span>
                      <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    </button>
                  </div>
                  {copiedField ? (
                    <p className="px-3.5 py-2 text-xs text-[#1E6B47] font-semibold">
                      Đã sao chép {copiedField === "paymentCode" ? "mã thanh toán" : "mã đơn"}.
                    </p>
                  ) : null}
                </div>
              </>
            ) : (
              <div className="space-y-4">
                <h2 className="font-display text-2xl font-semibold text-[#362720]">
                  Chi tiết đơn hàng
                </h2>
                <p className="text-sm text-[#5F4B41]">
                  Số tiền đơn hàng:{" "}
                  <strong className="text-[#362720] tabular-nums">
                    {formatVnd(order.totalAmount)}
                  </strong>
                </p>
              </div>
            )}

            <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-[#E8D9C8]">
              <Link
                href={`/order-result/${encodeURIComponent(order.orderCode)}`}
                className="text-sm font-semibold text-[#362720] hover:text-[#9A5138] underline underline-offset-4"
              >
                Xem chi tiết &amp; kết quả đơn hàng
              </Link>

              {canCancel ? (
                <button
                  type="button"
                  onClick={() => setCancelModalOpen(true)}
                  className="min-h-[40px] px-4 rounded-lg border border-[#A62B2B] text-[#A62B2B] hover:bg-[#FCECEC] text-sm font-semibold cursor-pointer"
                >
                  Hủy đơn hàng
                </button>
              ) : null}
            </div>
          </div>

          {/* Right Panel: Isolated Sandbox Simulator Box */}
          <div className="lg:col-span-5">
            {siteConfig.payment.simulatorEnabled && currentAttempt ? (
              <SandboxSimulatorBox
                orderCode={order.orderCode}
                paymentCode={currentAttempt.paymentCode}
                expectedAmount={currentAttempt.amount}
                orderToken={token}
                disabled={!isPendingBank}
                onSimulated={async (outcome) => {
                  if (outcome === "SUCCESS") {
                    router.push(`/order-result/${encodeURIComponent(order.orderCode)}`);
                    return;
                  }
                  await loadOrder(token, { silent: true });
                }}
                onError={async () => {
                  await loadOrder(token, { silent: true });
                }}
              />
            ) : (
              <StatusBanner
                tone="info"
                message="Trình mô phỏng thanh toán Sandbox hiện không được bật hoặc đơn hàng không ở trạng thái chờ thanh toán."
              />
            )}
          </div>
        </div>
      </div>

      <CancelOrderModal
        open={cancelModalOpen}
        orderCode={order.orderCode}
        cancelling={cancelling}
        onConfirm={handleConfirmCancel}
        onClose={() => setCancelModalOpen(false)}
      />
    </div>
  );
}
