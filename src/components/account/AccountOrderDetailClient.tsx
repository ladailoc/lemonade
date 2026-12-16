"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, RefreshCw, Tag, XCircle } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import {
  ApiError,
  cancelAccountOrder,
  fetchAccountOrderDetail,
} from "@/lib/api-client";
import { formatViDateTime, formatVnd } from "@/lib/formatters";
import type { OrderDetailResponse } from "@/types/api";
import { AccountShell } from "@/components/account/AccountShell";
import {
  OrderStatusBadge,
  PAYMENT_METHOD_LABEL,
  PaymentStatusBadge,
} from "@/components/checkout/OrderStatusBadges";
import { CancelOrderModal } from "@/components/checkout/CancelOrderModal";
import { OrderTimeline } from "@/components/checkout/OrderTimeline";
import { ReorderModal } from "@/components/checkout/ReorderModal";
import { EditorialImage } from "@/components/ui/EditorialImage";
import { ColdStartNotice, StatusBanner } from "@/components/ui/StatusBanner";

export function AccountOrderDetailClient({ orderCode }: { orderCode: string }) {
  const { user, isLoading: authLoading } = useAuth();
  const [data, setData] = useState<OrderDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSlow, setIsSlow] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [reorderOpen, setReorderOpen] = useState(false);

  const loadDetail = useCallback(async () => {
    if (authLoading || !user) return;
    setLoading(true);
    setError(null);
    setIsSlow(false);

    try {
      const res = await fetchAccountOrderDetail(orderCode, () => setIsSlow(true));
      setData(res);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Không thể tải chi tiết đơn hàng lúc này."
      );
    } finally {
      setLoading(false);
      setIsSlow(false);
    }
  }, [authLoading, user, orderCode]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const handleConfirmCancel = async () => {
    if (cancelling) return;
    setCancelling(true);
    setActionError(null);
    try {
      await cancelAccountOrder(orderCode, "Khách hàng hủy đơn từ tài khoản");
      setCancelModalOpen(false);
      await loadDetail();
    } catch (err) {
      setActionError(
        err instanceof ApiError
          ? err.message
          : "Không thể hủy đơn hàng lúc này."
      );
      setCancelModalOpen(false);
    } finally {
      setCancelling(false);
    }
  };

  return (
    <AccountShell
      title={`Chi tiết đơn ${orderCode}`}
      subtitle="Xem sản phẩm, địa chỉ giao hàng, ưu đãi áp dụng và trạng thái thanh toán."
    >
      <div className="space-y-6">
        <div>
          <Link
            href="/account/orders"
            className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-semibold text-[#362720] hover:text-[#9A5138]"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Quay lại danh sách đơn hàng</span>
          </Link>
        </div>

        <ColdStartNotice visible={isSlow} />

        {loading ? (
          <div className="h-80 rounded-2xl bg-[#F3E6D6] animate-pulse border border-[#E8D9C8]" />
        ) : error || !data ? (
          <StatusBanner
            tone="error"
            message={error || "Không tìm thấy thông tin đơn hàng."}
            onRetry={loadDetail}
          />
        ) : (
          <>
            {(() => {
              const { order, orderItems, paymentHistory } = data;
              const canCancel =
                (order.orderStatus === "PENDING_PAYMENT" &&
                  order.paymentStatus !== "PAID") ||
                (order.orderStatus === "PLACED" &&
                  order.paymentMethod === "COD" &&
                  order.paymentStatus === "UNPAID");

              const needsPaymentRetry =
                order.orderStatus === "PENDING_PAYMENT" &&
                (order.paymentStatus === "FAILED" ||
                  order.paymentStatus === "EXPIRED");

              const isPendingPayment =
                order.orderStatus === "PENDING_PAYMENT" &&
                order.paymentStatus === "PENDING";

              const productDiscount = order.productDiscountAmount ?? 0;
              const shippingDiscount = order.shippingDiscountAmount ?? 0;
              const totalDiscount =
                order.discountAmount > 0
                  ? order.discountAmount
                  : productDiscount + shippingDiscount;

              return (
                <>
                  {/* Order Summary Header Card */}
                  <section className="rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] p-5 sm:p-7 shadow-[0_2px_8px_rgba(54,39,32,0.06)] space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#9A5138]">
                          Mã đơn hàng
                        </p>
                        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#362720] break-anywhere mt-0.5">
                          {order.orderCode}
                        </h2>
                        <p className="text-xs sm:text-sm text-[#5F4B41] mt-1">
                          Đặt lúc {formatViDateTime(order.createdAt)} •{" "}
                          {PAYMENT_METHOD_LABEL[order.paymentMethod]}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2 shrink-0">
                        <OrderStatusBadge status={order.orderStatus} />
                        <PaymentStatusBadge status={order.paymentStatus} />
                      </div>
                    </div>

                    {actionError ? (
                      <StatusBanner tone="error" message={actionError} />
                    ) : null}

                    {needsPaymentRetry || isPendingPayment || canCancel ? (
                      <div className="pt-4 border-t border-[#E8D9C8] flex flex-wrap gap-3">
                        {needsPaymentRetry ? (
                          <Link
                            href={`/payment/${encodeURIComponent(order.orderCode)}`}
                            className="min-h-[44px] px-5 rounded-lg bg-[#362720] text-[#FFF8EF] hover:bg-[#4A362C] text-sm font-semibold inline-flex items-center gap-2"
                          >
                            <RefreshCw className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                            <span>Thử thanh toán lại</span>
                          </Link>
                        ) : null}

                        {isPendingPayment ? (
                          <Link
                            href={`/payment/${encodeURIComponent(order.orderCode)}`}
                            className="min-h-[44px] px-5 rounded-lg bg-[#F5D78E] text-[#362720] border border-[#C98064] hover:bg-[#EFC96E] text-sm font-semibold inline-flex items-center justify-center"
                          >
                            Mở trang thanh toán QR Sandbox
                          </Link>
                        ) : null}

                        {canCancel ? (
                          <button
                            type="button"
                            onClick={() => setCancelModalOpen(true)}
                            className="min-h-[44px] px-5 rounded-lg border border-[#A62B2B] text-[#A62B2B] hover:bg-[#FCECEC] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                          >
                            <XCircle className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                            <span>Hủy đơn hàng</span>
                          </button>
                        ) : null}

                        <button
                          type="button"
                          onClick={() => setReorderOpen(true)}
                          className="min-h-[44px] px-5 rounded-lg border border-[#362720] text-[#362720] hover:bg-[#FAF1E4] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                        >
                          <RefreshCw className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                          <span>Mua lại đơn hàng</span>
                        </button>
                      </div>
                    ) : (
                      <div className="pt-4 border-t border-[#E8D9C8] flex flex-wrap gap-3">
                        <button
                          type="button"
                          onClick={() => setReorderOpen(true)}
                          className="min-h-[44px] px-5 rounded-lg border border-[#362720] text-[#362720] hover:bg-[#FAF1E4] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                        >
                          <RefreshCw className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                          <span>Mua lại đơn hàng</span>
                        </button>
                      </div>
                    )}
                  </section>

                  <OrderTimeline
                    orderStatus={order.orderStatus}
                    paymentStatus={order.paymentStatus}
                    paymentMethod={order.paymentMethod}
                    statusHistory={data.statusHistory ?? []}
                  />

                  {/* Items & Shipping/Pricing Grid */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* Items Snapshot */}
                    <section className="lg:col-span-7 rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] p-5 sm:p-6 space-y-4">
                      <h3 className="font-display text-2xl font-semibold text-[#362720]">
                        Sản phẩm đã đặt ({orderItems.length})
                      </h3>
                      <div className="divide-y divide-[#E8D9C8]">
                        {orderItems.map((item) => (
                          <div key={item.id} className="py-3.5 flex items-center gap-4">
                            <div className="w-16 h-20 rounded-lg overflow-hidden bg-[#FAF1E4] border border-[#E8D9C8] shrink-0">
                              <EditorialImage
                                src={item.thumbnailUrlSnapshot}
                                alt={item.productNameSnapshot}
                                width={72}
                                height={90}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm sm:text-base font-semibold text-[#362720] line-clamp-2">
                                {item.productNameSnapshot}
                              </p>
                              {item.variantNameSnapshot ? (
                                <p className="text-xs text-[#5F4B41] mt-0.5">
                                  Phân loại: {item.variantNameSnapshot}
                                </p>
                              ) : null}
                              <p className="text-xs text-[#5F4B41] mt-0.5 tabular-nums">
                                SKU: {item.skuSnapshot} • {formatVnd(item.unitPriceSnapshot)} ×{" "}
                                {item.quantity}
                              </p>
                            </div>
                            <span className="text-sm sm:text-base font-bold text-[#362720] tabular-nums shrink-0">
                              {formatVnd(item.lineTotal)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </section>

                    {/* Shipping Snapshot + Pricing Breakdown */}
                    <div className="lg:col-span-5 space-y-6">
                      <section className="rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] p-5 sm:p-6 space-y-3">
                        <h3 className="font-display text-2xl font-semibold text-[#362720]">
                          Thông tin nhận hàng
                        </h3>
                        <dl className="text-sm space-y-2 text-[#5F4B41]">
                          <div>
                            <dt className="text-xs">Người nhận</dt>
                            <dd className="font-semibold text-[#362720]">
                              {order.customerName}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-xs">Số điện thoại</dt>
                            <dd className="font-semibold text-[#362720] tabular-nums">
                              {order.customerPhone}
                            </dd>
                          </div>
                          {order.customerEmail ? (
                            <div>
                              <dt className="text-xs">Email</dt>
                              <dd className="font-semibold text-[#362720] break-anywhere">
                                {order.customerEmail}
                              </dd>
                            </div>
                          ) : null}
                          <div>
                            <dt className="text-xs">Địa chỉ giao hàng</dt>
                            <dd className="font-semibold text-[#362720] break-anywhere">
                              {order.addressDetail}, {order.province}
                            </dd>
                          </div>
                          {order.note ? (
                            <div>
                              <dt className="text-xs">Ghi chú</dt>
                              <dd className="text-[#362720]">{order.note}</dd>
                            </div>
                          ) : null}
                        </dl>
                      </section>

                      <section className="rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] p-5 sm:p-6 space-y-3">
                        <h3 className="font-display text-2xl font-semibold text-[#362720]">
                          Chi tiết thanh toán
                        </h3>

                        {order.couponCodeSnapshot ? (
                          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FAF1E4] border border-[#D8C3AE] px-3 py-1 text-xs font-semibold text-[#9A5138]">
                            <Tag className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                            <span>Mã ưu đãi áp dụng: {order.couponCodeSnapshot}</span>
                          </div>
                        ) : null}

                        <div className="space-y-2 text-sm border-y border-[#E8D9C8] py-3.5">
                          <div className="flex justify-between text-[#5F4B41]">
                            <span>Tạm tính</span>
                            <span className="font-semibold text-[#362720] tabular-nums">
                              {formatVnd(order.subtotal)}
                            </span>
                          </div>

                          {productDiscount > 0 ? (
                            <div className="flex justify-between text-[#1E6B47]">
                              <span>Giảm giá sản phẩm</span>
                              <span className="font-semibold tabular-nums">
                                -{formatVnd(productDiscount)}
                              </span>
                            </div>
                          ) : null}

                          <div className="flex justify-between text-[#5F4B41]">
                            <span>Phí vận chuyển</span>
                            <span className="font-semibold text-[#362720] tabular-nums">
                              {order.shippingFee === 0
                                ? "Miễn phí (0đ)"
                                : formatVnd(order.shippingFee)}
                            </span>
                          </div>

                          {shippingDiscount > 0 ? (
                            <div className="flex justify-between text-[#1E6B47]">
                              <span>Giảm phí vận chuyển</span>
                              <span className="font-semibold tabular-nums">
                                -{formatVnd(shippingDiscount)}
                              </span>
                            </div>
                          ) : null}

                          {totalDiscount > 0 && productDiscount === 0 && shippingDiscount === 0 ? (
                            <div className="flex justify-between text-[#1E6B47]">
                              <span>Tổng giảm giá</span>
                              <span className="font-semibold tabular-nums">
                                -{formatVnd(totalDiscount)}
                              </span>
                            </div>
                          ) : null}
                        </div>

                        <div className="flex items-baseline justify-between">
                          <span className="text-base font-semibold text-[#362720]">
                            Tổng thanh toán
                          </span>
                          <span className="text-2xl font-bold text-[#9A5138] tabular-nums">
                            {formatVnd(order.totalAmount)}
                          </span>
                        </div>
                      </section>

                      {paymentHistory && paymentHistory.length > 0 ? (
                        <section className="rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] p-5 sm:p-6 space-y-3">
                          <h3 className="font-display text-xl font-semibold text-[#362720]">
                            Lịch sử lượt thanh toán
                          </h3>
                          <ul className="space-y-2.5 text-xs">
                            {paymentHistory.map((attempt) => (
                              <li
                                key={attempt.id}
                                className="rounded-lg bg-[#FAF1E4] border border-[#E8D9C8] p-3 flex items-center justify-between gap-2"
                              >
                                <div className="min-w-0">
                                  <p className="font-semibold text-[#362720]">
                                    Lượt #{attempt.attemptNumber} • {attempt.paymentCode}
                                  </p>
                                  <p className="text-[#5F4B41] mt-0.5">
                                    {attempt.status}
                                    {attempt.failureReason
                                      ? ` — ${attempt.failureReason}`
                                      : ""}
                                  </p>
                                </div>
                                <span className="font-bold text-[#362720] tabular-nums shrink-0">
                                  {formatVnd(attempt.amount)}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </section>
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

                  <ReorderModal
                    open={reorderOpen}
                    orderCode={order.orderCode}
                    onClose={() => setReorderOpen(false)}
                  />
                </>
              );
            })()}
          </>
        )}
      </div>
    </AccountShell>
  );
}
