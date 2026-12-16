import React from "react";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { OrderTimeline } from "@/components/checkout/OrderTimeline";
import {
  clearSelectedCouponCode,
  getSelectedCouponCode,
  setSelectedCouponCode,
} from "@/lib/coupon-storage";

describe("OrderTimeline & Coupon storage helpers (Phase 7-8)", () => {
  beforeEach(() => {
    clearSelectedCouponCode();
  });

  it("TC114/TC119: renders COD timeline with real timestamps and honest fallback for legacy orders", () => {
    const { rerender } = render(
      <OrderTimeline
        orderStatus="CONFIRMED"
        paymentStatus="UNPAID"
        paymentMethod="COD"
        statusHistory={[
          {
            id: "h-1",
            previousStatus: null,
            newStatus: "PLACED",
            actorType: "CUSTOMER",
            eventKey: "order_created",
            note: null,
            createdAt: "2026-12-15T10:00:00.000Z",
          },
          {
            id: "h-2",
            previousStatus: "PLACED",
            newStatus: "CONFIRMED",
            actorType: "ADMIN",
            eventKey: "admin_confirmed",
            note: null,
            createdAt: "2026-12-15T11:30:00.000Z",
          },
        ]}
      />
    );

    expect(screen.getByText("Đã đặt hàng")).toBeInTheDocument();
    expect(screen.getByText("Đã xác nhận")).toBeInTheDocument();
    expect(screen.queryByText(/Đơn hàng lịch sử/i)).not.toBeInTheDocument();

    // Legacy V2 order without statusHistory shows honest note without fake timestamps
    rerender(
      <OrderTimeline
        orderStatus="PLACED"
        paymentStatus="PAID"
        paymentMethod="BANK_TRANSFER"
        statusHistory={[]}
      />
    );
    expect(screen.getByText(/Đơn hàng lịch sử/i)).toBeInTheDocument();
  });

  it("TC118: renders cancelled banner cleanly", () => {
    render(
      <OrderTimeline
        orderStatus="CANCELLED"
        paymentStatus="EXPIRED"
        paymentMethod="BANK_TRANSFER"
        statusHistory={[
          {
            id: "h-c",
            previousStatus: "PENDING_PAYMENT",
            newStatus: "CANCELLED",
            actorType: "SYSTEM",
            eventKey: "stale_cancel",
            note: "Hết hạn quá 24h",
            createdAt: "2026-12-15T12:00:00.000Z",
          },
        ]}
      />
    );
    expect(screen.getByText("Đơn hàng đã được hủy")).toBeInTheDocument();
    expect(screen.getByText(/Hết hạn quá 24h/)).toBeInTheDocument();
  });

  it("normalizes coupon storage uppercase & clears cleanly", () => {
    setSelectedCouponCode("  glow50k ");
    expect(getSelectedCouponCode()).toBe("GLOW50K");
    clearSelectedCouponCode();
    expect(getSelectedCouponCode()).toBe("");
  });
});
