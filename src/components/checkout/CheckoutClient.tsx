"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, ChevronUp, Info, Lock, ShoppingBag } from "lucide-react";
import { useCart } from "@/store/cart-store";
import { useSiteConfig } from "@/store/site-config-context";
import { useAuth } from "@/components/auth/AuthProvider";
import {
  type CartStoredItem,
  clearBuyNowItem,
  getBuyNowItem,
} from "@/store/buy-now-store";
import { ApiError, createOrder, fetchAccountAddresses, validateCart } from "@/lib/api-client";
import { clearSelectedCouponCode, getSelectedCouponCode } from "@/lib/coupon-storage";
import { computeShippingFee, formatVnd } from "@/lib/formatters";
import { setOrderToken } from "@/lib/order-token";
import { saveOrderToHistory } from "@/lib/order-history";
import { checkoutFormSchema } from "@/lib/validators";
import type { AddressLabel, PaymentMethod, PricingSummary, UserAddress } from "@/types/api";
import { EditorialImage } from "@/components/ui/EditorialImage";
import { ColdStartNotice, StatusBanner } from "@/components/ui/StatusBanner";
import { CouponInputBox } from "@/components/checkout/CouponInputBox";
import { PriceChangeModal } from "@/components/checkout/PriceChangeModal";

function generateUuidV4(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

const COMMON_PROVINCES = [
  "TP. Hồ Chí Minh",
  "Hà Nội",
  "Đà Nẵng",
  "Cần Thơ",
  "Hải Phòng",
  "Bình Dương",
  "Đồng Nai",
  "Khánh Hòa",
  "Thừa Thiên Huế",
  "Lâm Đồng",
];

export function CheckoutClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const modeParam = searchParams.get("mode") === "buy-now" ? "buy-now" : "cart";

  const siteConfig = useSiteConfig();
  const { user } = useAuth();
  const { items: cartItems, isHydrated, clearCart } = useCart();

  const [buyNowItem, setBuyNowItemState] = useState<CartStoredItem | null>(null);
  const [buyNowLoaded, setBuyNowLoaded] = useState(false);

  useEffect(() => {
    if (modeParam === "buy-now") {
      setBuyNowItemState(getBuyNowItem());
    }
    setBuyNowLoaded(true);
  }, [modeParam]);

  const activeItems: CartStoredItem[] = useMemo(() => {
    if (modeParam === "buy-now") {
      return buyNowItem ? [buyNowItem] : [];
    }
    return cartItems;
  }, [modeParam, buyNowItem, cartItems]);

  const ready = modeParam === "buy-now" ? buyNowLoaded : isHydrated;

  // Pricing validated against Backend
  const [pricing, setPricing] = useState<PricingSummary | null>(null);
  const [validating, setValidating] = useState(false);
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);

  // Ephemeral Form State (NEVER persisted to localStorage)
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [province, setProvince] = useState("TP. Hồ Chí Minh");
  const [addressDetail, setAddressDetail] = useState("");
  const [note, setNote] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("COD");

  // Saved Address Book Integration (Authenticated Users only)
  const [savedAddresses, setSavedAddresses] = useState<UserAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>("manual");
  const [saveAddress, setSaveAddress] = useState(false);
  const [addressLabel, setAddressLabel] = useState<AddressLabel>("Nhà riêng");
  const [addressTouched, setAddressTouched] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [isSlow, setIsSlow] = useState(false);

  // Idempotency Key lifecycle
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => generateUuidV4());

  // 409 PRICE_CHANGED Modal state & Coupon
  const [couponCode, setCouponCode] = useState<string>(() => getSelectedCouponCode());
  const [couponWarning, setCouponWarning] = useState<string | null>(null);
  const [priceChangePricing, setPriceChangePricing] = useState<PricingSummary | null>(null);
  const [priceChangeModalOpen, setPriceChangeModalOpen] = useState(false);

  const localSubtotal = useMemo(
    () => activeItems.reduce((sum, item) => sum + item.snapshotPrice * item.quantity, 0),
    [activeItems]
  );
  const localShipping = computeShippingFee(
    localSubtotal,
    siteConfig.shipping.freeShipThreshold,
    siteConfig.shipping.standardFee
  );

  const effectiveSubtotal = pricing ? pricing.subtotal : localSubtotal;
  const effectiveShipping = pricing ? pricing.shippingFee : localShipping;
  const effectiveTotal = pricing ? pricing.totalAmount : localSubtotal + localShipping;
  const isZeroTotal = effectiveTotal === 0;

  useEffect(() => {
    if (!user) {
      setSavedAddresses([]);
      setSelectedAddressId("manual");
      setSaveAddress(false);
      return;
    }
    setCustomerName((prev) => (prev === "" ? user.fullName : prev));
    setCustomerPhone((prev) => (prev === "" && user.phone ? user.phone : prev));
    setCustomerEmail((prev) => (prev === "" ? user.email : prev));

    let active = true;
    fetchAccountAddresses()
      .then((res) => {
        if (!active) return;
        const list = res.items ?? [];
        setSavedAddresses(list);
        const def = list.find((a) => a.isDefault) ?? list[0];
        if (def && !addressTouched) {
          setSelectedAddressId(def.id);
          setCustomerName(def.recipientName);
          setCustomerPhone(def.recipientPhone);
          setProvince(def.province);
          setAddressDetail(def.addressDetail);
          setSaveAddress(false);
        }
      })
      .catch(() => {
        // Non-blocking: customer can still fill manual shipping info
      });
    return () => {
      active = false;
    };
  }, [user, addressTouched]);

  const handleSelectSavedAddress = (addressId: string) => {
    setSelectedAddressId(addressId);
    regenerateIdempotencyOnChange();
    setFieldErrors({});
    if (addressId === "manual") {
      setAddressTouched(true);
      setAddressDetail("");
      return;
    }
    const chosen = savedAddresses.find((a) => a.id === addressId);
    if (chosen) {
      setCustomerName(chosen.recipientName);
      setCustomerPhone(chosen.recipientPhone);
      setProvince(chosen.province);
      setAddressDetail(chosen.addressDetail);
      setSaveAddress(false);
    }
  };

  useEffect(() => {
    if (isZeroTotal && paymentMethod === "BANK_TRANSFER") {
      setPaymentMethod("COD");
    }
  }, [isZeroTotal, paymentMethod]);

  const refreshValidation = useCallback(async () => {
    if (!ready || activeItems.length === 0) return;
    setValidating(true);
    try {
      const res = await validateCart(
        activeItems.map((i) => ({
          productId: i.productId,
          variantId: i.variantId,
          quantity: i.quantity,
          expectedUnitPrice: i.snapshotPrice,
        })),
        localShipping,
        () => setIsSlow(true),
        couponCode || undefined
      );
      setPricing(res.pricing);
      setCouponWarning(res.coupon && !res.coupon.valid ? res.coupon.reason : null);
      if (!res.valid) {
        setSubmitError(
          "Một số sản phẩm trong đơn hàng hiện hết hàng hoặc không khả dụng. Vui lòng quay lại giỏ hàng để kiểm tra."
        );
      }
    } catch {
      // Allow checkout submit to still validate authoritatively on POST /api/orders
    } finally {
      setValidating(false);
      setIsSlow(false);
    }
  }, [ready, activeItems, localShipping, couponCode]);

  useEffect(() => {
    refreshValidation();
  }, [refreshValidation]);

  const regenerateIdempotencyOnChange = () => {
    if (submitError) setSubmitError(null);
    setIdempotencyKey(generateUuidV4());
  };

  const handleConfirmNewPrice = () => {
    if (priceChangePricing) {
      setPricing(priceChangePricing);
    }
    setPriceChangeModalOpen(false);
    setPriceChangePricing(null);
    setIdempotencyKey(generateUuidV4());
    setSubmitError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || activeItems.length === 0) return;

    setFieldErrors({});
    setSubmitError(null);

    const parsed = checkoutFormSchema.safeParse({
      customerName,
      customerPhone,
      customerEmail,
      province,
      addressDetail,
      note,
      paymentMethod,
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || "form");
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      const firstKey = Object.keys(nextErrors)[0];
      if (firstKey) {
        document.getElementById(`checkout-${firstKey}`)?.focus();
      }
      return;
    }

    setSubmitting(true);
    setIsSlow(false);

    try {
      const res = await createOrder(
        {
          mode: modeParam,
          customerName: parsed.data.customerName,
          customerPhone: parsed.data.customerPhone,
          customerEmail: parsed.data.customerEmail || undefined,
          province: parsed.data.province,
          addressDetail: parsed.data.addressDetail,
          note: parsed.data.note || undefined,
          paymentMethod: parsed.data.paymentMethod,
          items: activeItems.map((i) => ({
            productId: i.productId,
            variantId: i.variantId,
            quantity: i.quantity,
          })),
          couponCode: couponCode && !couponWarning ? couponCode : undefined,
          saveAddress: Boolean(user && selectedAddressId === "manual" && saveAddress),
          addressLabel: user && selectedAddressId === "manual" && saveAddress ? addressLabel : undefined,
          agreedSubtotal: effectiveSubtotal,
          agreedTotal: effectiveTotal,
        },
        idempotencyKey,
        () => setIsSlow(true)
      );

      // Save tab-scoped X-Order-Token in sessionStorage (zero URL ?token=)
      if (res.orderAccessToken) {
        setOrderToken(res.order.orderCode, res.orderAccessToken);
      }
      saveOrderToHistory({
        orderCode: res.order.orderCode,
        createdAt: res.order.createdAt,
        totalAmount: res.order.totalAmount,
        paymentMethod: res.order.paymentMethod,
        orderStatus: res.order.orderStatus,
        paymentStatus: res.order.paymentStatus,
        itemCount: activeItems.length,
        firstItemName: activeItems[0]?.name ?? null,
      });

      // Clear ONLY active mode storage — Buy Now keeps Cart intact
      clearSelectedCouponCode();
      if (modeParam === "buy-now") {
        clearBuyNowItem();
      } else {
        clearCart();
      }

      if (res.order.paymentStatus === "PAID" || res.order.totalAmount === 0) {
        router.push(`/order-result/${encodeURIComponent(res.order.orderCode)}`);
      } else {
        router.push(`/payment/${encodeURIComponent(res.order.orderCode)}`);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === "PRICE_CHANGED" && err.details?.pricing) {
          setPriceChangePricing(err.details.pricing as PricingSummary);
          setPriceChangeModalOpen(true);
          return;
        }
        if (err.code === "IDEMPOTENCY_KEY_CONFLICT") {
          setIdempotencyKey(generateUuidV4());
          setSubmitError(
            "Thông tin đơn hàng vừa thay đổi so với phiên gửi trước. Hệ thống đã tạo mã xác nhận mới, vui lòng bấm xác nhận đặt hàng lại."
          );
          return;
        }
        setSubmitError(err.message);
      } else {
        setSubmitError("Không thể hoàn tất đặt hàng lúc này. Vui lòng thử lại.");
      }
    } finally {
      setSubmitting(false);
      setIsSlow(false);
    }
  };

  if (!ready) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-14">
        <div className="h-10 w-64 rounded bg-[#F3E6D6] animate-pulse mb-6" />
        <div className="h-96 w-full rounded-xl bg-[#F3E6D6] animate-pulse" />
      </div>
    );
  }

  if (activeItems.length === 0) {
    return (
      <div className="bg-[#FFF8EF] text-[#362720] py-16 px-4">
        <div className="max-w-xl mx-auto rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] p-10 text-center">
          <div className="w-14 h-14 rounded-full bg-[#FAF1E4] border border-[#E8D9C8] flex items-center justify-center mx-auto mb-4">
            <ShoppingBag className="w-6 h-6 text-[#9A5138]" strokeWidth={1.5} aria-hidden="true" />
          </div>
          <h1 className="font-display text-3xl font-bold text-[#362720]">
            {modeParam === "buy-now"
              ? "Phiên Mua ngay đã hết hoặc trống"
              : "Giỏ hàng của bạn đang trống"}
          </h1>
          <p className="text-sm text-[#5F4B41] mt-2">
            Vui lòng chọn sản phẩm trước khi tiến hành thanh toán.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href="/products"
              className="min-h-[44px] px-6 rounded-lg bg-[#362720] text-[#FFF8EF] text-sm font-semibold inline-flex items-center justify-center"
            >
              Khám phá sản phẩm
            </Link>
            <Link
              href="/cart"
              className="min-h-[44px] px-6 rounded-lg border border-[#362720] text-[#362720] text-sm font-semibold inline-flex items-center justify-center"
            >
              Xem giỏ hàng
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const orderItemsSummaryList = (
    <div className="space-y-3">
      {activeItems.map((item) => (
        <div
          key={`${item.productId}-${item.variantId ?? "default"}`}
          className="flex items-center gap-3"
        >
          <div className="w-14 h-16 rounded-lg overflow-hidden bg-[#FAF1E4] border border-[#E8D9C8] shrink-0">
            <EditorialImage
              src={item.thumbnailUrl}
              alt={item.name}
              width={64}
              height={72}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-[#362720] line-clamp-1">{item.name}</p>
            {item.variantName ? (
              <p className="text-xs text-[#5F4B41] truncate">{item.variantName}</p>
            ) : null}
            <p className="text-xs text-[#5F4B41] tabular-nums">SL: {item.quantity}</p>
          </div>
          <span className="text-sm font-bold text-[#362720] tabular-nums shrink-0">
            {formatVnd(item.snapshotPrice * item.quantity)}
          </span>
        </div>
      ))}
    </div>
  );

  return (
    <div className="bg-[#FFF8EF] text-[#362720] py-8 sm:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
        <div className="mb-6">
          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-[#362720]">
            Thanh toán đơn hàng
          </h1>
          {modeParam === "buy-now" ? (
            <div className="mt-3 inline-flex items-center gap-2 rounded-lg bg-[#EBF4FA] border border-[#A6CBE3] text-[#22577A] px-3.5 py-2 text-xs sm:text-sm font-medium">
              <Info className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>
                Đang thanh toán nhanh cho sản phẩm đã chọn (Giỏ hàng hiện tại của bạn vẫn được giữ nguyên).
              </span>
            </div>
          ) : null}
        </div>

        <ColdStartNotice visible={isSlow} />

        {/* Mobile Collapsible Order Summary Accordion (<1024px) */}
        <div className="lg:hidden mb-6 rounded-xl bg-[#FFFFFF] border border-[#E8D9C8] overflow-hidden">
          <button
            type="button"
            onClick={() => setMobileSummaryOpen((v) => !v)}
            aria-expanded={mobileSummaryOpen}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-2 text-sm font-semibold text-[#362720] bg-[#FAF1E4] cursor-pointer"
          >
            <span>
              Đơn hàng của bạn ({activeItems.reduce((s, i) => s + i.quantity, 0)} sản phẩm) •{" "}
              <strong className="tabular-nums text-[#9A5138]">{formatVnd(effectiveTotal)}</strong>
            </span>
            {mobileSummaryOpen ? (
              <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
          </button>
          {mobileSummaryOpen ? (
            <div className="p-4 border-t border-[#E8D9C8] space-y-4">
              {orderItemsSummaryList}
              <div className="pt-3 border-t border-[#E8D9C8] space-y-1.5 text-sm">
                <div className="flex justify-between text-[#5F4B41]">
                  <span>Tạm tính</span>
                  <span className="tabular-nums">{formatVnd(effectiveSubtotal)}</span>
                </div>
                <div className="flex justify-between text-[#5F4B41]">
                  <span>Phí vận chuyển</span>
                  <span className="tabular-nums">
                    {effectiveShipping === 0 ? "Miễn phí (0đ)" : formatVnd(effectiveShipping)}
                  </span>
                </div>
              </div>
            </div>
          ) : null}
        </div>

        {submitError ? (
          <StatusBanner tone="error" message={submitError} className="mb-6" />
        ) : null}

        <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left 7 Cols: Customer & Payment Form */}
          <div className="lg:col-span-7 space-y-6">
            {/* Section 1: Receiver Info */}
            <div className="rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] p-5 sm:p-7 space-y-4">
              <h2 className="font-display text-2xl font-semibold text-[#362720]">
                1. Thông tin người nhận
              </h2>

              <div>
                <label htmlFor="checkout-customerName" className="block text-sm font-semibold mb-1.5">
                  Họ và tên <span className="text-[#A62B2B]">*</span>
                </label>
                <input
                  id="checkout-customerName"
                  type="text"
                  value={customerName}
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                    regenerateIdempotencyOnChange();
                    if (fieldErrors.customerName) setFieldErrors((f) => ({ ...f, customerName: "" }));
                  }}
                  placeholder="Nguyễn Văn A"
                  className={`w-full h-12 rounded-lg px-3.5 text-sm border ${
                    fieldErrors.customerName
                      ? "border-[#A62B2B] bg-[#FCECEC]"
                      : "border-[#D8C3AE] bg-[#FFFFFF]"
                  }`}
                />
                {fieldErrors.customerName ? (
                  <p role="alert" className="mt-1 text-xs text-[#A62B2B] font-medium">
                    {fieldErrors.customerName}
                  </p>
                ) : null}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="checkout-customerPhone" className="block text-sm font-semibold mb-1.5">
                    Số điện thoại <span className="text-[#A62B2B]">*</span>
                  </label>
                  <input
                    id="checkout-customerPhone"
                    type="tel"
                    inputMode="tel"
                    value={customerPhone}
                    onChange={(e) => {
                      setCustomerPhone(e.target.value);
                      regenerateIdempotencyOnChange();
                      if (fieldErrors.customerPhone) setFieldErrors((f) => ({ ...f, customerPhone: "" }));
                    }}
                    placeholder="0912345678 hoặc +84 912 345 678"
                    className={`w-full h-12 rounded-lg px-3.5 text-sm border ${
                      fieldErrors.customerPhone
                        ? "border-[#A62B2B] bg-[#FCECEC]"
                        : "border-[#D8C3AE] bg-[#FFFFFF]"
                    }`}
                  />
                  {fieldErrors.customerPhone ? (
                    <p role="alert" className="mt-1 text-xs text-[#A62B2B] font-medium">
                      {fieldErrors.customerPhone}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label htmlFor="checkout-customerEmail" className="block text-sm font-semibold mb-1.5">
                    Email (tùy chọn)
                  </label>
                  <input
                    id="checkout-customerEmail"
                    type="email"
                    value={customerEmail}
                    onChange={(e) => {
                      setCustomerEmail(e.target.value);
                      regenerateIdempotencyOnChange();
                      if (fieldErrors.customerEmail) setFieldErrors((f) => ({ ...f, customerEmail: "" }));
                    }}
                    placeholder="nguyenvana@example.com"
                    className={`w-full h-12 rounded-lg px-3.5 text-sm border ${
                      fieldErrors.customerEmail
                        ? "border-[#A62B2B] bg-[#FCECEC]"
                        : "border-[#D8C3AE] bg-[#FFFFFF]"
                    }`}
                  />
                  {fieldErrors.customerEmail ? (
                    <p role="alert" className="mt-1 text-xs text-[#A62B2B] font-medium">
                      {fieldErrors.customerEmail}
                    </p>
                  ) : null}
                </div>
              </div>
            </div>

            {/* Section 2: Shipping Address */}
            <div className="rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] p-5 sm:p-7 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-2xl font-semibold text-[#362720]">
                  2. Địa chỉ giao hàng
                </h2>
                {user ? (
                  <Link
                    href="/account/addresses"
                    className="text-xs font-semibold text-[#9A5138] hover:underline"
                  >
                    Quản lý sổ địa chỉ
                  </Link>
                ) : null}
              </div>

              {user && savedAddresses.length > 0 ? (
                <div className="space-y-2 rounded-xl bg-[#FAF1E4] border border-[#E8D9C8] p-3.5">
                  <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#5F4B41]">
                    Chọn từ sổ địa chỉ đã lưu
                  </p>
                  <div className="grid grid-cols-1 gap-2">
                    {savedAddresses.map((addr) => (
                      <label
                        key={addr.id}
                        className={`flex items-start gap-2.5 p-3 rounded-lg border cursor-pointer transition-colors ${
                          selectedAddressId === addr.id
                            ? "border-[#362720] bg-[#FFFFFF]"
                            : "border-[#E8D9C8] bg-[#FFF8EF]"
                        }`}
                      >
                        <input
                          type="radio"
                          name="savedAddress"
                          value={addr.id}
                          checked={selectedAddressId === addr.id}
                          onChange={() => handleSelectSavedAddress(addr.id)}
                          className="mt-0.5 accent-[#362720] w-4 h-4 shrink-0"
                        />
                        <div className="min-w-0 flex-1 text-xs sm:text-sm">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-semibold text-[#362720]">
                              {addr.recipientName}
                            </span>
                            <span className="text-[#5F4B41]">• {addr.recipientPhone}</span>
                            <span className="rounded bg-[#F5D78E] px-1.5 py-0.5 text-[10px] font-semibold text-[#362720]">
                              {addr.label}
                            </span>
                            {addr.isDefault ? (
                              <span className="rounded bg-[#362720] px-1.5 py-0.5 text-[10px] font-semibold text-[#FFF8EF]">
                                Mặc định
                              </span>
                            ) : null}
                          </div>
                          <p className="text-[#5F4B41] mt-0.5">
                            {addr.addressDetail}, {addr.province}
                          </p>
                        </div>
                      </label>
                    ))}
                    <label
                      className={`flex items-center gap-2.5 p-3 rounded-lg border cursor-pointer transition-colors ${
                        selectedAddressId === "manual"
                          ? "border-[#362720] bg-[#FFFFFF]"
                          : "border-[#E8D9C8] bg-[#FFF8EF]"
                      }`}
                    >
                      <input
                        type="radio"
                        name="savedAddress"
                        value="manual"
                        checked={selectedAddressId === "manual"}
                        onChange={() => handleSelectSavedAddress("manual")}
                        className="accent-[#362720] w-4 h-4 shrink-0"
                      />
                      <span className="text-xs sm:text-sm font-medium text-[#362720]">
                        Nhập địa chỉ giao hàng khác
                      </span>
                    </label>
                  </div>
                </div>
              ) : null}

              <div>
                <label htmlFor="checkout-province" className="block text-sm font-semibold mb-1.5">
                  Tỉnh / Thành phố <span className="text-[#A62B2B]">*</span>
                </label>
                <input
                  id="checkout-province"
                  list="vn-provinces"
                  type="text"
                  value={province}
                  onChange={(e) => {
                    setAddressTouched(true);
                    setSelectedAddressId("manual");
                    setProvince(e.target.value);
                    regenerateIdempotencyOnChange();
                    if (fieldErrors.province) setFieldErrors((f) => ({ ...f, province: "" }));
                  }}
                  placeholder="Chọn hoặc nhập Tỉnh / Thành phố"
                  className={`w-full h-12 rounded-lg px-3.5 text-sm border ${
                    fieldErrors.province
                      ? "border-[#A62B2B] bg-[#FCECEC]"
                      : "border-[#D8C3AE] bg-[#FFFFFF]"
                  }`}
                />
                <datalist id="vn-provinces">
                  {COMMON_PROVINCES.map((p) => (
                    <option key={p} value={p} />
                  ))}
                </datalist>
                {fieldErrors.province ? (
                  <p role="alert" className="mt-1 text-xs text-[#A62B2B] font-medium">
                    {fieldErrors.province}
                  </p>
                ) : null}
              </div>

              <div>
                <label htmlFor="checkout-addressDetail" className="block text-sm font-semibold mb-1.5">
                  Địa chỉ chi tiết (Số nhà, đường, phường/xã, quận/huyện){" "}
                  <span className="text-[#A62B2B]">*</span>
                </label>
                <input
                  id="checkout-addressDetail"
                  type="text"
                  value={addressDetail}
                  onChange={(e) => {
                    setAddressTouched(true);
                    setSelectedAddressId("manual");
                    setAddressDetail(e.target.value);
                    regenerateIdempotencyOnChange();
                    if (fieldErrors.addressDetail) setFieldErrors((f) => ({ ...f, addressDetail: "" }));
                  }}
                  placeholder="VD: 123 Lê Lợi, Phường Bến Thành, Quận 1"
                  className={`w-full h-12 rounded-lg px-3.5 text-sm border ${
                    fieldErrors.addressDetail
                      ? "border-[#A62B2B] bg-[#FCECEC]"
                      : "border-[#D8C3AE] bg-[#FFFFFF]"
                  }`}
                />
                {fieldErrors.addressDetail ? (
                  <p role="alert" className="mt-1 text-xs text-[#A62B2B] font-medium">
                    {fieldErrors.addressDetail}
                  </p>
                ) : null}
              </div>

              {user && selectedAddressId === "manual" ? (
                <div className="rounded-lg bg-[#FAF1E4] border border-[#E8D9C8] p-3.5 space-y-2.5">
                  <label className="flex items-center gap-2.5 text-sm font-medium text-[#362720] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={saveAddress}
                      onChange={(e) => setSaveAddress(e.target.checked)}
                      className="w-4 h-4 accent-[#362720]"
                    />
                    <span>Lưu địa chỉ này vào Sổ địa chỉ của tôi</span>
                  </label>
                  {saveAddress ? (
                    <div className="flex flex-wrap items-center gap-2 pl-6">
                      <span className="text-xs text-[#5F4B41]">Tên gợi nhớ:</span>
                      {(["Nhà riêng", "Văn phòng", "Khác"] as AddressLabel[]).map((lbl) => (
                        <button
                          key={lbl}
                          type="button"
                          onClick={() => setAddressLabel(lbl)}
                          className={`min-h-[32px] px-3 rounded-full text-xs font-semibold border cursor-pointer ${
                            addressLabel === lbl
                              ? "bg-[#362720] text-[#FFF8EF] border-[#362720]"
                              : "bg-[#FFFFFF] text-[#362720] border-[#D8C3AE]"
                          }`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : null}

              <div>
                <label htmlFor="checkout-note" className="block text-sm font-semibold mb-1.5">
                  Ghi chú đơn hàng (tùy chọn)
                </label>
                <textarea
                  id="checkout-note"
                  rows={2}
                  value={note}
                  onChange={(e) => {
                    setNote(e.target.value);
                    regenerateIdempotencyOnChange();
                  }}
                  placeholder="VD: Giao giờ hành chính, gọi trước khi giao..."
                  className="w-full rounded-lg px-3.5 py-2.5 text-sm border border-[#D8C3AE] bg-[#FFFFFF]"
                />
              </div>
            </div>

            {/* Section 3: Payment Method */}
            <div className="rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] p-5 sm:p-7 space-y-4">
              <h2 className="font-display text-2xl font-semibold text-[#362720]">
                3. Phương thức thanh toán
              </h2>

              {isZeroTotal ? (
                <StatusBanner
                  tone="info"
                  message="Đơn hàng 0đ được xác nhận thanh toán tự động ngay khi đặt hàng (không cần bước chuyển khoản)."
                />
              ) : null}

              <div className="space-y-3">
                <label
                  className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-colors ${
                    paymentMethod === "COD"
                      ? "border-2 border-[#362720] bg-[#FAF1E4]"
                      : "border-[#D8C3AE] bg-[#FFFFFF]"
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="COD"
                    checked={paymentMethod === "COD"}
                    onChange={() => {
                      setPaymentMethod("COD");
                      regenerateIdempotencyOnChange();
                    }}
                    className="mt-1 accent-[#362720] w-4 h-4"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#362720]">
                      Thanh toán khi nhận hàng (COD)
                    </p>
                    <p className="text-xs text-[#5F4B41] mt-1">
                      Đơn hàng được xác nhận ngay và thanh toán bằng tiền mặt khi nhận hàng.
                    </p>
                  </div>
                </label>

                <label
                  className={`flex items-start gap-3 p-4 rounded-xl border transition-colors ${
                    isZeroTotal
                      ? "opacity-50 cursor-not-allowed border-[#D8C3AE] bg-[#FAF1E4]"
                      : paymentMethod === "BANK_TRANSFER"
                        ? "border-2 border-[#362720] bg-[#FAF1E4] cursor-pointer"
                        : "border-[#D8C3AE] bg-[#FFFFFF] cursor-pointer"
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="BANK_TRANSFER"
                    disabled={isZeroTotal}
                    checked={paymentMethod === "BANK_TRANSFER"}
                    onChange={() => {
                      if (isZeroTotal) return;
                      setPaymentMethod("BANK_TRANSFER");
                      regenerateIdempotencyOnChange();
                    }}
                    className="mt-1 accent-[#362720] w-4 h-4"
                  />
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-[#362720]">
                        Chuyển khoản ngân hàng QR (Sandbox)
                      </p>
                      <span className="rounded-full bg-[#FDF3DF] text-[#8C530A] border border-[#E9C47A] px-2.5 py-0.5 text-[11px] font-semibold">
                        MÔI TRƯỜNG THỬ NGHIỆM
                      </span>
                    </div>
                    <p className="text-xs text-[#5F4B41]">
                      Hiển thị mã QR thử nghiệm với thời gian giữ tồn kho 15 phút (không phát sinh giao dịch tiền thật).
                    </p>
                  </div>
                </label>
              </div>
            </div>
          </div>

          {/* Right 5 Cols: Desktop Sticky Order Summary */}
          <aside className="lg:col-span-5">
            <div className="rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] p-6 space-y-5 lg:sticky lg:top-24 shadow-[0_2px_8px_rgba(54,39,32,0.06)]">
              <h2 className="font-display text-2xl font-semibold text-[#362720]">
                Tóm tắt đơn hàng
              </h2>

              <div className="hidden lg:block max-h-[300px] overflow-y-auto pr-1">
                {orderItemsSummaryList}
              </div>

              <CouponInputBox
                subtotal={effectiveSubtotal}
                appliedCode={couponCode}
                onApplyCode={(code) => {
                  setCouponCode(code);
                  regenerateIdempotencyOnChange();
                }}
                onClearCode={() => {
                  setCouponCode("");
                  setCouponWarning(null);
                  regenerateIdempotencyOnChange();
                }}
                serverCouponWarning={couponWarning}
              />

              <div className="space-y-2.5 text-sm border-y border-[#E8D9C8] py-4">
                <div className="flex justify-between text-[#5F4B41]">
                  <span>Tạm tính</span>
                  <span className="font-semibold text-[#362720] tabular-nums">
                    {formatVnd(effectiveSubtotal)}
                  </span>
                </div>
                {(pricing?.productDiscountAmount ?? 0) > 0 ? (
                  <div className="flex justify-between text-[#1E6B47]">
                    <span>Giảm giá sản phẩm</span>
                    <span className="font-semibold tabular-nums">
                      -{formatVnd(pricing?.productDiscountAmount ?? 0)}
                    </span>
                  </div>
                ) : null}
                <div className="flex justify-between text-[#5F4B41]">
                  <span>Phí vận chuyển</span>
                  <span className="font-semibold text-[#362720] tabular-nums">
                    {effectiveShipping === 0 ? "Miễn phí (0đ)" : formatVnd(effectiveShipping)}
                  </span>
                </div>
                {(pricing?.shippingDiscountAmount ?? 0) > 0 ? (
                  <div className="flex justify-between text-[#1E6B47]">
                    <span>Giảm phí vận chuyển</span>
                    <span className="font-semibold tabular-nums">
                      -{formatVnd(pricing?.shippingDiscountAmount ?? 0)}
                    </span>
                  </div>
                ) : null}
              </div>

              <div className="flex items-baseline justify-between">
                <span className="text-base font-semibold text-[#362720]">Tổng thanh toán</span>
                <span className="text-2xl font-bold text-[#9A5138] tabular-nums">
                  {formatVnd(effectiveTotal)}
                </span>
              </div>

              <button
                type="submit"
                disabled={submitting || validating}
                className="w-full min-h-[52px] rounded-lg bg-[#362720] text-[#FFF8EF] hover:bg-[#4A362C] disabled:opacity-50 disabled:cursor-not-allowed text-base font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Lock className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>{submitting ? "Đang xử lý đơn hàng..." : "Xác nhận đặt hàng"}</span>
              </button>

              <p className="text-xs text-[#5F4B41] text-center leading-relaxed">
                Thông tin khách hàng chỉ phục vụ xử lý đơn hàng thực hành và không lưu vào localStorage trình duyệt.
              </p>
            </div>
          </aside>
        </form>
      </div>

      <PriceChangeModal
        open={priceChangeModalOpen}
        oldSubtotal={effectiveSubtotal}
        oldTotal={effectiveTotal}
        newPricing={priceChangePricing}
        onConfirmNewPrice={handleConfirmNewPrice}
        onBackToCart={() => {
          setPriceChangeModalOpen(false);
          router.push("/cart");
        }}
      />
    </div>
  );
}
