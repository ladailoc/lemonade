"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  RefreshCw,
  ShoppingBag,
  XCircle,
} from "lucide-react";
import {
  ApiError,
  cancelOrder,
  fetchOrderByCode,
  retryOrderPayment,
} from "@/lib/api-client";
import { formatViDateTime, formatVnd } from "@/lib/formatters";
import { getOrderToken, removeOrderToken } from "@/lib/order-token";
import { saveOrderToHistory } from "@/lib/order-history";
import type { OrderDetailResponse, OrderStatus } from "@/types/api";
import { EditorialImage } from "@/components/ui/EditorialImage";
import { ColdStartNotice, StatusBanner } from "@/components/ui/StatusBanner";
import {
  ORDER_STATUS_LABEL,
  OrderStatusBadge,
  PAYMENT_METHOD_LABEL,
  PaymentStatusBadge,
} from "@/components/checkout/OrderStatusBadges";
import { PhoneVerificationGate } from "@/components/checkout/PhoneVerificationGate";
import { CancelOrderModal } from "@/components/checkout/CancelOrderModal";
import { OrderTimeline } from "@/components/checkout/OrderTimeline";
import { ReorderModal } from "@/components/checkout/ReorderModal";

const FULFILLMENT_STEPS: OrderStatus[] = [
  "PLACED",
  "CONFIRMED",
  "PROCESSING",
  "SHIPPING",
  "COMPLETED",
];

export function OrderResultClient({ orderCode }: { orderCode: string }) {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [tokenChecked, setTokenChecked] = useState(false);
  const [needsVerification, setNeedsVerification] = useState(false);

  const [data, setData] = useState<OrderDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSlow, setIsSlow] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);
  const [reorderOpen, setReorderOpen] = useState(false);

  useEffect(() => {
    const stored = getOrderToken(orderCode);
    setToken(stored);
    setNeedsVerification(!stored);
    setTokenChecked(true);
  }, [orderCode]);

  const loadOrder = useCallback(
    async (activeToken: string) => {
      setLoading(true);
      setError(null);
      setIsSlow(false);

      try {
        const res = await fetchOrderByCode(orderCode, activeToken, () => setIsSlow(true));
        setData(res);
        saveOrderToHistory({
          orderCode: res.order.orderCode,
          createdAt: res.order.createdAt,
          totalAmount: res.order.totalAmount,
          paymentMethod: res.order.paymentMethod,
          orderStatus: res.order.orderStatus,
          paymentStatus: res.order.paymentStatus,
          itemCount: res.orderItems.length,
          firstItemName: res.orderItems[0]?.productNameSnapshot ?? null,
        });
      } catch (err) {
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
          removeOrderToken(orderCode);
          setToken(null);
          setNeedsVerification(true);
        } else {
          setError(
            err instanceof ApiError
              ? err.message
              : "Không thể tải thông tin đơn hàng lúc này."
          );
        }
      } finally {
        setLoading(false);
        setIsSlow(false);
      }
    },
    [orderCode]
  );

  useEffect(() => {
    if (!tokenChecked) return;
    if (token) {
      loadOrder(token);
    } else {
      setLoading(false);
    }
  }, [tokenChecked, token, loadOrder]);

  const handleConfirmCancel = async () => {
    if (!token || cancelling) return;
    setCancelling(true);
    setActionError(null);
    try {
      await cancelOrder(orderCode, token, "Khách hàng hủy đơn tại trang kết quả đơn hàng");
      setCancelModalOpen(false);
      await loadOrder(token);
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.message : "Không thể hủy đơn hàng lúc này."
      );
      setCancelModalOpen(false);
    } finally {
      setCancelling(false);
    }
  };

  const handleRetryPayment = async () => {
    if (!token || retrying) return;
    setRetrying(true);
    setActionError(null);
    try {
      await retryOrderPayment(orderCode, token);
      router.push(`/payment/${encodeURIComponent(orderCode)}`);
    } catch (err) {
      setActionError(
        err instanceof ApiError
          ? err.message
          : "Không thể tạo phiên thanh toán mới lúc này."
      );
    } finally {
      setRetrying(false);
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

  const { order, orderItems } = data;
  const canCancel =
    (order.orderStatus === "PENDING_PAYMENT" && order.paymentStatus !== "PAID") ||
    (order.orderStatus === "PLACED" &&
      order.paymentMethod === "COD" &&
      order.paymentStatus === "UNPAID");

  // Hero state classification (COD UNPAID, Bank PENDING, PAID, FAILED, EXPIRED, CANCELLED)
  let heroTone: "success" | "warning" | "error" | "info" = "info";
  let heroTitle = "Thông tin đơn hàng";
  let heroSubtitle = "";

  if (order.orderStatus === "CANCELLED") {
    heroTone = "error";
    heroTitle = "Đơn hàng đã bị hủy";
    heroSubtitle = "Đơn hàng đã được hủy và hoàn trả tồn kho theo quy định.";
  } else if (order.paymentStatus === "PAID") {
    heroTone = "success";
    heroTitle = "Thanh toán thành công & Đã tiếp nhận đơn hàng";
    heroSubtitle = "Thanh toán của bạn đã được xác nhận. LEMONADE. đang chuẩn bị đơn hàng.";
  } else if (order.paymentMethod === "COD" && order.paymentStatus === "UNPAID") {
    heroTone = "success";
    heroTitle = "Đặt hàng thành công (COD)";
    heroSubtitle = "Đơn hàng đã được ghi nhận. Bạn sẽ thanh toán khi nhận hàng.";
  } else if (order.paymentStatus === "PENDING") {
    heroTone = "warning";
    heroTitle = "Đơn hàng đang chờ thanh toán";
    heroSubtitle = "Vui lòng hoàn tất thanh toán chuyển khoản Sandbox trong thời gian giữ chỗ 15 phút.";
  } else if (order.paymentStatus === "FAILED") {
    heroTone = "error";
    heroTitle = "Thanh toán thất bại";
    heroSubtitle = "Lượt thanh toán gần nhất chưa thành công. Bạn có thể thử thanh toán lại.";
  } else if (order.paymentStatus === "EXPIRED") {
    heroTone = "error";
    heroTitle = "Phiên thanh toán đã hết hạn";
    heroSubtitle = "Phiên giữ chỗ đã hết hạn 15 phút. Bạn có thể thử thanh toán lại nếu sản phẩm còn hàng.";
  }

  const HeroIcon =
    heroTone === "success"
      ? CheckCircle2
      : heroTone === "warning"
        ? Clock
        : heroTone === "error"
          ? XCircle
          : AlertTriangle;

  const activeStepIndex = FULFILLMENT_STEPS.indexOf(order.orderStatus);

  return (
    <div className="bg-[#FFF8EF] text-[#362720] py-10 sm:py-14">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-10 space-y-6">
        {/* Hero Status Card */}
        <div className="rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] p-6 sm:p-8 shadow-[0_2px_8px_rgba(54,39,32,0.06)]">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div
                className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 border ${
                  heroTone === "success"
                    ? "bg-[#EAF5EE] text-[#1E6B47] border-[#A9D7BF]"
                    : heroTone === "warning"
                      ? "bg-[#FDF3DF] text-[#8C530A] border-[#E9C47A]"
                      : "bg-[#FCECEC] text-[#A62B2B] border-[#E8ACAC]"
                }`}
              >
                <HeroIcon className="w-6 h-6" strokeWidth={1.75} aria-hidden="true" />
              </div>
              <div>
                <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-[#362720]">
                  {heroTitle}
                </h1>
                <p className="text-sm text-[#5F4B41] mt-1">{heroSubtitle}</p>
                <p className="text-xs text-[#5F4B41] mt-2">
                  Mã đơn: <strong className="text-[#362720] break-anywhere">{order.orderCode}</strong> •{" "}
                  Ngày tạo: {formatViDateTime(order.createdAt)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 shrink-0">
              <OrderStatusBadge status={order.orderStatus} />
              <PaymentStatusBadge status={order.paymentStatus} />
            </div>
          </div>

          {/* Fulfillment Stepper */}
          {order.orderStatus !== "CANCELLED" && order.orderStatus !== "PENDING_PAYMENT" ? (
            <div className="mt-7 pt-6 border-t border-[#E8D9C8]">
              <ol className="grid grid-cols-1 md:grid-cols-5 gap-3">
                {FULFILLMENT_STEPS.map((step, idx) => {
                  const done = activeStepIndex >= idx;
                  return (
                    <li
                      key={step}
                      className={`rounded-lg px-3 py-2.5 border text-xs font-semibold flex items-center gap-2 ${
                        done
                          ? "bg-[#EAF5EE] border-[#A9D7BF] text-[#1E6B47]"
                          : "bg-[#FAF1E4] border-[#E8D9C8] text-[#5F4B41]"
                      }`}
                    >
                      <span className="w-5 h-5 rounded-full border border-current flex items-center justify-center text-[11px] shrink-0">
                        {idx + 1}
                      </span>
                      <span>{ORDER_STATUS_LABEL[step]}</span>
                    </li>
                  );
                })}
              </ol>
            </div>
          ) : null}

          {actionError ? <StatusBanner tone="error" message={actionError} className="mt-5" /> : null}

          {/* Action Buttons */}
          <div className="mt-6 pt-5 border-t border-[#E8D9C8] flex flex-wrap gap-3">
            {order.orderStatus === "PENDING_PAYMENT" && order.paymentStatus === "PENDING" ? (
              <Link
                href={`/payment/${encodeURIComponent(order.orderCode)}`}
                className="min-h-[44px] px-5 rounded-lg bg-[#362720] text-[#FFF8EF] hover:bg-[#4A362C] text-sm font-semibold inline-flex items-center justify-center"
              >
                Mở trang thanh toán QR Sandbox
              </Link>
            ) : null}

            {order.orderStatus === "PENDING_PAYMENT" &&
            (order.paymentStatus === "FAILED" || order.paymentStatus === "EXPIRED") ? (
              <button
                type="button"
                disabled={retrying}
                onClick={handleRetryPayment}
                className="min-h-[44px] px-5 rounded-lg bg-[#362720] text-[#FFF8EF] hover:bg-[#4A362C] disabled:opacity-50 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                <span>{retrying ? "Đang tạo lượt mới..." : "Thử thanh toán lại"}</span>
              </button>
            ) : null}

            {canCancel ? (
              <button
                type="button"
                onClick={() => setCancelModalOpen(true)}
                className="min-h-[44px] px-5 rounded-lg border border-[#A62B2B] text-[#A62B2B] hover:bg-[#FCECEC] text-sm font-semibold cursor-pointer"
              >
                Hủy đơn hàng
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => setReorderOpen(true)}
              className="min-h-[44px] px-5 rounded-lg bg-[#F5D78E] text-[#362720] border border-[#C98064] hover:bg-[#EFC96E] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Mua lại đơn hàng</span>
            </button>

            <Link
              href="/products"
              className="min-h-[44px] px-5 rounded-lg border border-[#362720] text-[#362720] hover:bg-[#FAF1E4] text-sm font-semibold inline-flex items-center gap-2"
            >
              <ShoppingBag className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Tiếp tục mua sắm</span>
            </Link>
          </div>
        </div>

        <OrderTimeline
          orderStatus={order.orderStatus}
          paymentStatus={order.paymentStatus}
          paymentMethod={order.paymentMethod}
          statusHistory={data.statusHistory ?? []}
        />

        {/* Details Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Line Items Snapshot */}
          <div className="lg:col-span-7 rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] p-6 space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#362720]">
              Sản phẩm trong đơn hàng
            </h2>
            <div className="divide-y divide-[#E8D9C8]">
              {orderItems.map((item) => (
                <div key={item.id} className="py-3.5 flex items-center gap-4">
                  <div className="w-16 h-20 rounded-lg overflow-hidden bg-[#FAF1E4] border border-[#E8D9C8] shrink-0">
                    <EditorialImage
                      src={item.thumbnailUrlSnapshot}
                      alt={item.productNameSnapshot}
                      width={80}
                      height={100}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm text-[#362720]">
                      {item.productNameSnapshot}
                    </p>
                    {item.variantNameSnapshot ? (
                      <p className="text-xs text-[#5F4B41] mt-0.5">
                        Phân loại: {item.variantNameSnapshot}
                      </p>
                    ) : null}
                    <p className="text-xs text-[#5F4B41] mt-1 tabular-nums">
                      {formatVnd(item.unitPriceSnapshot)} × {item.quantity}
                    </p>
                  </div>
                  <span className="text-sm font-bold text-[#362720] tabular-nums shrink-0">
                    {formatVnd(item.lineTotal)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Shipping & Totals */}
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] p-6 space-y-3 text-sm">
              <h2 className="font-display text-2xl font-semibold text-[#362720] mb-2">
                Thông tin giao nhận
              </h2>
              <p>
                <span className="text-[#5F4B41]">Người nhận:</span>{" "}
                <strong>{order.customerName}</strong>
              </p>
              <p>
                <span className="text-[#5F4B41]">Số điện thoại:</span>{" "}
                <strong className="tabular-nums">{order.customerPhone}</strong>
              </p>
              {order.customerEmail ? (
                <p className="break-anywhere">
                  <span className="text-[#5F4B41]">Email:</span> {order.customerEmail}
                </p>
              ) : null}
              <p className="break-anywhere">
                <span className="text-[#5F4B41]">Địa chỉ:</span> {order.addressDetail},{" "}
                {order.province}
              </p>
              {order.note ? (
                <p className="break-anywhere">
                  <span className="text-[#5F4B41]">Ghi chú:</span> {order.note}
                </p>
              ) : null}
              <p>
                <span className="text-[#5F4B41]">Phương thức:</span>{" "}
                <strong>{PAYMENT_METHOD_LABEL[order.paymentMethod]}</strong>
              </p>
            </div>

            <div className="rounded-2xl bg-[#FAF1E4] border border-[#E8D9C8] p-6 space-y-2.5 text-sm">
              <div className="flex justify-between text-[#5F4B41]">
                <span>Tạm tính</span>
                <span className="tabular-nums">{formatVnd(order.subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#5F4B41]">
                <span>Phí vận chuyển</span>
                <span className="tabular-nums">
                  {order.shippingFee === 0 ? "Miễn phí (0đ)" : formatVnd(order.shippingFee)}
                </span>
              </div>
              <div className="pt-2.5 border-t border-[#E8D9C8] flex items-baseline justify-between">
                <span className="font-semibold text-[#362720]">Tổng cộng</span>
                <span className="text-xl font-bold text-[#9A5138] tabular-nums">
                  {formatVnd(order.totalAmount)}
                </span>
              </div>
            </div>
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

      <ReorderModal
        open={reorderOpen}
        orderCode={order.orderCode}
        orderToken={token}
        onClose={() => setReorderOpen(false)}
      />
    </div>
  );
}
