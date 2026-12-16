"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Clock,
  PackageSearch,
  Phone,
  Search,
  Trash2,
} from "lucide-react";
import {
  ApiError,
  fetchOrderHistorySummaries,
  trackOrder,
  trackOrdersByPhone,
} from "@/lib/api-client";
import { formatViDateTime, formatVnd } from "@/lib/formatters";
import {
  clearLocalOrderHistory,
  getLocalOrderHistory,
  type LocalOrderHistoryEntry,
  removeOrderFromHistory,
  saveOrderToHistory,
  updateOrderHistoryStatuses,
} from "@/lib/order-history";
import { getOrderToken, setOrderToken } from "@/lib/order-token";
import { trackByOrderCodeSchema, trackByPhoneSchema } from "@/lib/validators";
import type { OrderStatusHistoryItem, TrackOrderSummary } from "@/types/api";
import { ColdStartNotice, StatusBanner } from "@/components/ui/StatusBanner";
import {
  OrderStatusBadge,
  PAYMENT_METHOD_LABEL,
  PaymentStatusBadge,
} from "@/components/checkout/OrderStatusBadges";
import { OrderTimeline } from "@/components/checkout/OrderTimeline";

type LookupTab = "code" | "phone";

function syncSummaryToHistory(summary: TrackOrderSummary): LocalOrderHistoryEntry[] {
  saveOrderToHistory({
    orderCode: summary.orderCode,
    createdAt: summary.createdAt,
    totalAmount: summary.totalAmount,
    paymentMethod: summary.paymentMethod,
    orderStatus: summary.orderStatus,
    paymentStatus: summary.paymentStatus,
    itemCount: summary.itemCount,
    firstItemName: summary.firstItemName ?? null,
  });
  return getLocalOrderHistory();
}

export function TrackOrderClient() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<LookupTab>("code");

  // Tab 1: By Order Code (+ optional phone)
  const [orderCode, setOrderCode] = useState("");
  const [phone, setPhone] = useState("");
  const [codeFieldErrors, setCodeFieldErrors] = useState<Record<string, string>>({});
  const [codeResult, setCodeResult] = useState<{
    summary: TrackOrderSummary;
    statusHistory: OrderStatusHistoryItem[];
    hasToken: boolean;
  } | null>(null);

  // Tab 2: By Phone
  const [phoneOnly, setPhoneOnly] = useState("");
  const [searchedPhone, setSearchedPhone] = useState("");
  const [phoneFieldError, setPhoneFieldError] = useState<string | null>(null);
  const [phoneResults, setPhoneResults] = useState<TrackOrderSummary[] | null>(null);
  const [openingCode, setOpeningCode] = useState<string | null>(null);

  // Shared request state
  const [apiError, setApiError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [isSlow, setIsSlow] = useState(false);

  // Device order history (Zero-PII localStorage)
  const [history, setHistory] = useState<LocalOrderHistoryEntry[]>([]);
  const [historySyncing, setHistorySyncing] = useState(false);

  useEffect(() => {
    const local = getLocalOrderHistory();
    setHistory(local);
    if (local.length === 0) return;

    let cancelled = false;
    setHistorySyncing(true);
    fetchOrderHistorySummaries(local.map((item) => item.orderCode))
      .then((res) => {
        if (cancelled) return;
        const merged = updateOrderHistoryStatuses(res.items);
        setHistory(merged);
      })
      .catch(() => {
        // Keep cached local status gracefully if server is unreachable
      })
      .finally(() => {
        if (!cancelled) setHistorySyncing(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const switchTab = (tab: LookupTab) => {
    setActiveTab(tab);
    setApiError(null);
    setCodeFieldErrors({});
    setPhoneFieldError(null);
  };

  const runLookupByCode = async (targetCode: string, targetPhone?: string) => {
    setCodeFieldErrors({});
    setApiError(null);
    setCodeResult(null);

    const parsed = trackByOrderCodeSchema.safeParse({
      orderCode: targetCode,
      phone: targetPhone ?? "",
    });
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || "form");
        if (!errs[key]) errs[key] = issue.message;
      }
      setCodeFieldErrors(errs);
      return;
    }

    setLoading(true);
    setIsSlow(false);

    try {
      const res = await trackOrder(
        parsed.data.orderCode,
        parsed.data.phone,
        () => setIsSlow(true)
      );
      if (res.orderAccessToken) {
        setOrderToken(res.orderSummary.orderCode, res.orderAccessToken);
      }
      setHistory(syncSummaryToHistory(res.orderSummary));
      setCodeResult({
        summary: res.orderSummary,
        statusHistory: res.statusHistory ?? [],
        hasToken: Boolean(
          res.orderAccessToken || getOrderToken(res.orderSummary.orderCode)
        ),
      });
    } catch (err) {
      setApiError(
        err instanceof ApiError
          ? err.message
          : "Không tìm thấy đơn hàng khớp với thông tin đã nhập."
      );
    } finally {
      setLoading(false);
      setIsSlow(false);
    }
  };

  const handleCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await runLookupByCode(orderCode, phone);
  };

  const handlePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPhoneFieldError(null);
    setApiError(null);
    setPhoneResults(null);

    const parsed = trackByPhoneSchema.safeParse({ phone: phoneOnly });
    if (!parsed.success) {
      setPhoneFieldError(parsed.error.issues[0]?.message || "Số điện thoại không hợp lệ");
      return;
    }

    setLoading(true);
    setIsSlow(false);

    try {
      const res = await trackOrdersByPhone(parsed.data.phone, () => setIsSlow(true));
      setSearchedPhone(parsed.data.phone);
      setPhoneResults(res.items);
      for (const item of res.items.slice(0, 5)) {
        saveOrderToHistory({
          orderCode: item.orderCode,
          createdAt: item.createdAt,
          totalAmount: item.totalAmount,
          paymentMethod: item.paymentMethod,
          orderStatus: item.orderStatus,
          paymentStatus: item.paymentStatus,
          itemCount: item.itemCount,
          firstItemName: item.firstItemName ?? null,
        });
      }
      setHistory(getLocalOrderHistory());
    } catch (err) {
      setApiError(
        err instanceof ApiError
          ? err.message
          : "Không tìm thấy đơn hàng nào khớp với số điện thoại đã nhập."
      );
    } finally {
      setLoading(false);
      setIsSlow(false);
    }
  };

  const handleOpenFromPhoneResult = async (
    item: TrackOrderSummary,
    destination: "payment" | "detail"
  ) => {
    const targetPath =
      destination === "payment"
        ? `/payment/${encodeURIComponent(item.orderCode)}`
        : `/order-result/${encodeURIComponent(item.orderCode)}`;

    if (getOrderToken(item.orderCode) || !searchedPhone) {
      router.push(targetPath);
      return;
    }

    setOpeningCode(item.orderCode);
    setApiError(null);
    try {
      const res = await trackOrder(item.orderCode, searchedPhone);
      if (res.orderAccessToken) {
        setOrderToken(res.orderSummary.orderCode, res.orderAccessToken);
      }
      router.push(targetPath);
    } catch (err) {
      setApiError(
        err instanceof ApiError
          ? err.message
          : "Không thể mở chi tiết đơn hàng lúc này."
      );
    } finally {
      setOpeningCode(null);
    }
  };

  const handleQuickLookupFromHistory = async (entry: LocalOrderHistoryEntry) => {
    setActiveTab("code");
    setOrderCode(entry.orderCode);
    setPhone("");
    await runLookupByCode(entry.orderCode);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleRemoveHistoryItem = (targetCode: string) => {
    setHistory(removeOrderFromHistory(targetCode));
  };

  const handleClearAllHistory = () => {
    clearLocalOrderHistory();
    setHistory([]);
  };

  return (
    <div className="bg-[#FFF8EF] text-[#362720] py-10 sm:py-14 px-4">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-full bg-[#F5D78E] border border-[#C98064]/40 flex items-center justify-center mx-auto mb-3">
            <PackageSearch className="w-6 h-6 text-[#362720]" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-[#362720]">
            Tra cứu đơn hàng
          </h1>
          <p className="text-sm sm:text-base text-[#5F4B41] max-w-[54ch] mx-auto">
            Kiểm tra trạng thái thanh toán và giao nhận theo mã đơn hàng, theo số điện thoại hoặc xem lại lịch sử đặt hàng của bạn.
          </p>
        </div>

        <ColdStartNotice visible={isSlow} />

        {/* Lookup Card with 2 Tabs */}
        <div className="rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] overflow-hidden shadow-[0_2px_8px_rgba(54,39,32,0.06)]">
          <div
            role="tablist"
            aria-label="Phương thức tra cứu đơn hàng"
            className="grid grid-cols-2 border-b border-[#E8D9C8] bg-[#FAF1E4]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "code"}
              onClick={() => switchTab("code")}
              className={`min-h-[48px] px-4 py-3 text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                activeTab === "code"
                  ? "bg-[#FFFFFF] text-[#362720] border-b-2 border-[#362720]"
                  : "text-[#5F4B41] hover:text-[#362720]"
              }`}
            >
              <Search className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>Theo mã đơn</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "phone"}
              onClick={() => switchTab("phone")}
              className={`min-h-[48px] px-4 py-3 text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                activeTab === "phone"
                  ? "bg-[#FFFFFF] text-[#362720] border-b-2 border-[#362720]"
                  : "text-[#5F4B41] hover:text-[#362720]"
              }`}
            >
              <Phone className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>Theo số điện thoại</span>
            </button>
          </div>

          {activeTab === "code" ? (
            <form onSubmit={handleCodeSubmit} noValidate className="p-6 sm:p-8 space-y-4">
              <div>
                <label htmlFor="track-order-code" className="block text-sm font-semibold mb-1.5">
                  Mã đơn hàng <span className="text-[#A62B2B]">*</span>
                </label>
                <input
                  id="track-order-code"
                  type="text"
                  value={orderCode}
                  onChange={(e) => {
                    setOrderCode(e.target.value);
                    if (codeFieldErrors.orderCode) {
                      setCodeFieldErrors((f) => ({ ...f, orderCode: "" }));
                    }
                  }}
                  placeholder="VD: LMN-20261213-A1B2C3"
                  className={`w-full h-12 rounded-lg px-3.5 text-sm border ${
                    codeFieldErrors.orderCode
                      ? "border-[#A62B2B] bg-[#FCECEC]"
                      : "border-[#D8C3AE] bg-[#FFFFFF]"
                  }`}
                />
                {codeFieldErrors.orderCode ? (
                  <p role="alert" className="mt-1 text-xs text-[#A62B2B] font-medium">
                    {codeFieldErrors.orderCode}
                  </p>
                ) : null}
              </div>

              <div>
                <label htmlFor="track-order-phone" className="block text-sm font-semibold mb-1.5">
                  Số điện thoại đặt hàng{" "}
                  <span className="text-xs font-normal text-[#5F4B41]">(tùy chọn)</span>
                </label>
                <input
                  id="track-order-phone"
                  type="tel"
                  inputMode="tel"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (codeFieldErrors.phone) {
                      setCodeFieldErrors((f) => ({ ...f, phone: "" }));
                    }
                  }}
                  placeholder="VD: 0912345678 hoặc +84 912 345 678"
                  className={`w-full h-12 rounded-lg px-3.5 text-sm border ${
                    codeFieldErrors.phone
                      ? "border-[#A62B2B] bg-[#FCECEC]"
                      : "border-[#D8C3AE] bg-[#FFFFFF]"
                  }`}
                />
                {codeFieldErrors.phone ? (
                  <p role="alert" className="mt-1 text-xs text-[#A62B2B] font-medium">
                    {codeFieldErrors.phone}
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-[#5F4B41]">
                    Nhập thêm số điện thoại để xem chi tiết đầy đủ hoặc thanh toán ngay không cần xác minh lại.
                  </p>
                )}
              </div>

              {apiError ? <StatusBanner tone="error" message={apiError} /> : null}

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[48px] rounded-lg bg-[#362720] text-[#FFF8EF] hover:bg-[#4A362C] disabled:opacity-50 text-sm sm:text-base font-semibold cursor-pointer"
              >
                {loading ? "Đang tra cứu..." : "Tra cứu đơn hàng"}
              </button>
            </form>
          ) : (
            <form onSubmit={handlePhoneSubmit} noValidate className="p-6 sm:p-8 space-y-4">
              <div>
                <label htmlFor="track-by-phone-input" className="block text-sm font-semibold mb-1.5">
                  Số điện thoại đặt hàng <span className="text-[#A62B2B]">*</span>
                </label>
                <input
                  id="track-by-phone-input"
                  type="tel"
                  inputMode="tel"
                  value={phoneOnly}
                  onChange={(e) => {
                    setPhoneOnly(e.target.value);
                    if (phoneFieldError) setPhoneFieldError(null);
                  }}
                  placeholder="VD: 0912345678 hoặc +84 912 345 678"
                  className={`w-full h-12 rounded-lg px-3.5 text-sm border ${
                    phoneFieldError
                      ? "border-[#A62B2B] bg-[#FCECEC]"
                      : "border-[#D8C3AE] bg-[#FFFFFF]"
                  }`}
                />
                {phoneFieldError ? (
                  <p role="alert" className="mt-1 text-xs text-[#A62B2B] font-medium">
                    {phoneFieldError}
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-[#5F4B41]">
                    Hiển thị các đơn hàng gần nhất đặt bằng số điện thoại này (tối đa 20 đơn).
                  </p>
                )}
              </div>

              {apiError ? <StatusBanner tone="error" message={apiError} /> : null}

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[48px] rounded-lg bg-[#362720] text-[#FFF8EF] hover:bg-[#4A362C] disabled:opacity-50 text-sm sm:text-base font-semibold cursor-pointer"
              >
                {loading ? "Đang tìm kiếm..." : "Tìm đơn theo số điện thoại"}
              </button>
            </form>
          )}
        </div>

        {/* Result: Single Order Lookup (Tab 1) */}
        {activeTab === "code" && codeResult ? (
          <div className="rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] p-6 sm:p-8 space-y-5 shadow-[0_2px_8px_rgba(54,39,32,0.06)]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E8D9C8]">
              <div>
                <p className="text-xs uppercase tracking-wider text-[#5F4B41] font-semibold">
                  Kết quả tra cứu (đã ẩn một phần thông tin cá nhân)
                </p>
                <h2 className="font-display text-2xl font-bold text-[#362720] mt-1 break-anywhere">
                  {codeResult.summary.orderCode}
                </h2>
              </div>
              <div className="flex flex-wrap gap-2">
                <OrderStatusBadge status={codeResult.summary.orderStatus} />
                <PaymentStatusBadge status={codeResult.summary.paymentStatus} />
              </div>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-xs text-[#5F4B41]">Người nhận</dt>
                <dd className="font-semibold mt-0.5">{codeResult.summary.customerNameMasked}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#5F4B41]">Số điện thoại</dt>
                <dd className="font-semibold mt-0.5 tabular-nums">{codeResult.summary.phoneMasked}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-[#5F4B41]">Địa chỉ giao hàng</dt>
                <dd className="font-semibold mt-0.5 break-anywhere">{codeResult.summary.addressMasked}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#5F4B41]">Phương thức</dt>
                <dd className="font-semibold mt-0.5">
                  {PAYMENT_METHOD_LABEL[codeResult.summary.paymentMethod]}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#5F4B41]">Tổng thanh toán</dt>
                <dd className="font-bold text-[#9A5138] mt-0.5 tabular-nums">
                  {formatVnd(codeResult.summary.totalAmount)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#5F4B41]">Ngày đặt</dt>
                <dd className="font-semibold mt-0.5">{formatViDateTime(codeResult.summary.createdAt)}</dd>
              </div>
              {codeResult.summary.firstItemName ? (
                <div>
                  <dt className="text-xs text-[#5F4B41]">Sản phẩm</dt>
                  <dd className="font-semibold mt-0.5">
                    {codeResult.summary.firstItemName}
                    {codeResult.summary.itemCount && codeResult.summary.itemCount > 1
                      ? ` (+${codeResult.summary.itemCount - 1} sản phẩm khác)`
                      : ""}
                  </dd>
                </div>
              ) : null}
            </dl>

            {!codeResult.hasToken ? (
              <p className="text-xs text-[#5F4B41] bg-[#FAF1E4] border border-[#E8D9C8] rounded-lg px-3.5 py-2.5">
                Bạn đang tra cứu nhanh chỉ bằng mã đơn. Khi mở chi tiết hoặc thanh toán, hệ thống sẽ yêu cầu nhập số điện thoại đặt hàng để bảo vệ thông tin cá nhân.
              </p>
            ) : null}

            <OrderTimeline
              orderStatus={codeResult.summary.orderStatus}
              paymentStatus={codeResult.summary.paymentStatus}
              paymentMethod={codeResult.summary.paymentMethod}
              statusHistory={codeResult.statusHistory}
            />

            <div className="pt-4 border-t border-[#E8D9C8] flex flex-wrap gap-3">
              {codeResult.summary.orderStatus === "PENDING_PAYMENT" ? (
                <Link
                  href={`/payment/${encodeURIComponent(codeResult.summary.orderCode)}`}
                  className="min-h-[44px] px-5 rounded-lg bg-[#362720] text-[#FFF8EF] hover:bg-[#4A362C] text-sm font-semibold inline-flex items-center gap-2"
                >
                  <span>Mở cổng thanh toán Sandbox</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                </Link>
              ) : null}
              <Link
                href={`/order-result/${encodeURIComponent(codeResult.summary.orderCode)}`}
                className="min-h-[44px] px-5 rounded-lg border border-[#362720] text-[#362720] hover:bg-[#FAF1E4] text-sm font-semibold inline-flex items-center gap-2"
              >
                <span>Mở chi tiết đơn hàng</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              </Link>
            </div>
          </div>
        ) : null}

        {/* Result: Orders By Phone (Tab 2) */}
        {activeTab === "phone" && phoneResults ? (
          <section
            aria-label="Danh sách đơn hàng theo số điện thoại"
            className="rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] p-6 sm:p-8 space-y-4 shadow-[0_2px_8px_rgba(54,39,32,0.06)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E8D9C8]">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#362720]">
                  Đơn hàng theo số điện thoại
                </h2>
                <p className="text-xs text-[#5F4B41] mt-0.5">
                  Tìm thấy {phoneResults.length} đơn hàng gần nhất (đã ẩn một phần thông tin cá nhân).
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {phoneResults.map((item) => (
                <div
                  key={item.orderCode}
                  className="rounded-xl border border-[#E8D9C8] bg-[#FFF8EF]/60 p-4 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <p className="font-display text-lg font-bold text-[#362720] break-anywhere">
                        {item.orderCode}
                      </p>
                      <p className="text-xs text-[#5F4B41]">
                        {formatViDateTime(item.createdAt)} • {item.customerNameMasked} • {item.addressMasked}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <OrderStatusBadge status={item.orderStatus} />
                      <PaymentStatusBadge status={item.paymentStatus} />
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[#E8D9C8]/70 text-sm">
                    <div className="space-y-0.5">
                      {item.firstItemName ? (
                        <p className="text-[#362720] font-medium">
                          {item.firstItemName}
                          {item.itemCount && item.itemCount > 1
                            ? ` (+${item.itemCount - 1} sản phẩm khác)`
                            : ""}
                        </p>
                      ) : null}
                      <p className="text-xs text-[#5F4B41]">
                        {PAYMENT_METHOD_LABEL[item.paymentMethod]} •{" "}
                        <strong className="text-[#9A5138] text-sm tabular-nums">
                          {formatVnd(item.totalAmount)}
                        </strong>
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {item.orderStatus === "PENDING_PAYMENT" ? (
                        <button
                          type="button"
                          disabled={openingCode === item.orderCode}
                          onClick={() => handleOpenFromPhoneResult(item, "payment")}
                          className="min-h-[40px] px-4 rounded-lg bg-[#362720] text-[#FFF8EF] hover:bg-[#4A362C] disabled:opacity-50 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <span>Thanh toán tiếp</span>
                          <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                        </button>
                      ) : null}
                      <button
                        type="button"
                        disabled={openingCode === item.orderCode}
                        onClick={() => handleOpenFromPhoneResult(item, "detail")}
                        className="min-h-[40px] px-4 rounded-lg border border-[#362720] text-[#362720] hover:bg-[#FAF1E4] disabled:opacity-50 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <span>
                          {openingCode === item.orderCode ? "Đang mở..." : "Mở chi tiết"}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* Device Order History Section */}
        <section
          aria-labelledby="order-history-heading"
          className="rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] p-6 sm:p-8 space-y-4 shadow-[0_2px_8px_rgba(54,39,32,0.06)]"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E8D9C8]">
            <div className="flex items-center gap-2.5">
              <Clock className="w-5 h-5 text-[#9A5138] shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <div>
                <h2 id="order-history-heading" className="font-display text-2xl font-bold text-[#362720]">
                  Lịch sử đặt hàng
                </h2>
                <p className="text-xs text-[#5F4B41]">
                  Các đơn hàng đã đặt hoặc tra cứu trên trình duyệt này
                  {historySyncing ? " • Đang cập nhật trạng thái..." : "."}
                </p>
              </div>
            </div>

            {history.length > 0 ? (
              <button
                type="button"
                onClick={handleClearAllHistory}
                className="min-h-[36px] px-3 rounded-lg border border-[#D8C3AE] text-xs font-semibold text-[#5F4B41] hover:text-[#A62B2B] hover:border-[#A62B2B] transition-colors cursor-pointer"
              >
                Xóa lịch sử
              </button>
            ) : null}
          </div>

          {history.length === 0 ? (
            <div className="py-6 text-center space-y-2">
              <p className="text-sm text-[#5F4B41]">
                Chưa có đơn hàng nào được lưu trong lịch sử trình duyệt này.
              </p>
              <p className="text-xs text-[#7A655A]">
                Bạn có thể tra cứu đơn hàng bằng mã đơn hoặc số điện thoại ở khung phía trên, hoặc{" "}
                <Link href="/products" className="text-[#9A5138] font-semibold underline underline-offset-4">
                  khám phá sản phẩm
                </Link>
                .
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {history.map((entry) => (
                <div
                  key={entry.orderCode}
                  className="rounded-xl border border-[#E8D9C8] bg-[#FAF1E4]/55 p-4 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <p className="font-display text-lg font-bold text-[#362720] break-anywhere">
                        {entry.orderCode}
                      </p>
                      <p className="text-xs text-[#5F4B41]">
                        {formatViDateTime(entry.createdAt)} • {PAYMENT_METHOD_LABEL[entry.paymentMethod]}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <OrderStatusBadge status={entry.orderStatus} />
                      <PaymentStatusBadge status={entry.paymentStatus} />
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[#E8D9C8]/80 text-sm">
                    <div className="space-y-0.5 min-w-0">
                      {entry.firstItemName ? (
                        <p className="text-[#362720] font-medium">
                          {entry.firstItemName}
                          {entry.itemCount && entry.itemCount > 1
                            ? ` (+${entry.itemCount - 1} sản phẩm khác)`
                            : ""}
                        </p>
                      ) : null}
                      <p className="text-xs text-[#5F4B41]">
                        Tổng thanh toán:{" "}
                        <strong className="text-[#9A5138] text-sm tabular-nums">
                          {formatVnd(entry.totalAmount)}
                        </strong>
                      </p>
                    </div>

                    <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleQuickLookupFromHistory(entry)}
                        className="min-h-[38px] px-3.5 rounded-lg border border-[#362720] text-[#362720] hover:bg-[#FFFFFF] text-xs font-semibold cursor-pointer"
                      >
                        Kiểm tra nhanh
                      </button>
                      <Link
                        href={
                          entry.orderStatus === "PENDING_PAYMENT"
                            ? `/payment/${encodeURIComponent(entry.orderCode)}`
                            : `/order-result/${encodeURIComponent(entry.orderCode)}`
                        }
                        className="min-h-[38px] px-3.5 rounded-lg bg-[#362720] text-[#FFF8EF] hover:bg-[#4A362C] text-xs font-semibold inline-flex items-center gap-1.5"
                      >
                        <span>
                          {entry.orderStatus === "PENDING_PAYMENT" ? "Thanh toán" : "Xem chi tiết"}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleRemoveHistoryItem(entry.orderCode)}
                        aria-label={`Xóa đơn ${entry.orderCode} khỏi lịch sử`}
                        className="w-9 h-9 rounded-lg border border-[#D8C3AE] text-[#5F4B41] hover:text-[#A62B2B] hover:border-[#A62B2B] flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
              <p className="text-[11px] text-[#7A655A] pt-1">
                Bảo mật: Lịch sử chỉ lưu mã đơn và trạng thái tóm tắt trên trình duyệt này, không lưu họ tên, số điện thoại hay địa chỉ.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
