import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { SandboxSimulatorBox } from "@/components/checkout/SandboxSimulatorBox";

describe("SandboxSimulatorBox BUG-001 Fix (TC88)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("never calls onSimulated('SUCCESS') when backend returns 400 AMOUNT_MISMATCH", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: false,
          error: {
            code: "AMOUNT_MISMATCH",
            message: "Số tiền chuyển khoản không khớp với tổng đơn hàng.",
          },
        }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" },
        }
      )
    );

    const onSimulated = vi.fn().mockResolvedValue(undefined);
    const onError = vi.fn().mockResolvedValue(undefined);

    render(
      <SandboxSimulatorBox
        orderCode="LMN-20261215-TEST01"
        paymentCode="PAY-TEST-001"
        expectedAmount={299000}
        orderToken="order-token-xyz"
        onSimulated={onSimulated}
        onError={onError}
      />
    );

    const amountInput = screen.getByLabelText(/Số tiền chuyển khoản/i);
    fireEvent.change(amountInput, { target: { value: "100000" } });

    const successBtn = screen.getByRole("button", {
      name: /Mô phỏng Thành công \(PAID\)/i,
    });
    fireEvent.click(successBtn);

    await waitFor(() => {
      expect(
        screen.getByText("Số tiền chuyển khoản không khớp với tổng đơn hàng.")
      ).toBeInTheDocument();
    });

    expect(onSimulated).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it("falls back to onSimulated('FAIL') instead of 'SUCCESS' on 409 PAYMENT_EXPIRED when onError is omitted", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: false,
          error: {
            code: "PAYMENT_EXPIRED",
            message: "Phiên thanh toán đã hết hạn.",
          },
        }),
        {
          status: 409,
          headers: { "Content-Type": "application/json" },
        }
      )
    );

    const onSimulated = vi.fn().mockResolvedValue(undefined);

    render(
      <SandboxSimulatorBox
        orderCode="LMN-20261215-TEST02"
        paymentCode="PAY-TEST-002"
        expectedAmount={299000}
        orderToken="order-token-xyz"
        onSimulated={onSimulated}
      />
    );

    fireEvent.click(
      screen.getByRole("button", { name: /Mô phỏng Thành công \(PAID\)/i })
    );

    await waitFor(() => {
      expect(screen.getByText("Phiên thanh toán đã hết hạn.")).toBeInTheDocument();
    });

    expect(onSimulated).toHaveBeenCalledTimes(1);
    expect(onSimulated).toHaveBeenCalledWith("FAIL");
    expect(onSimulated).not.toHaveBeenCalledWith("SUCCESS");
  });

  it("passes X-Order-Token and calls onSimulated('SUCCESS') only on 200 OK", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          sandboxBanner: "SANDBOX",
          order: { orderCode: "LMN-20261215-TEST03", paymentStatus: "PAID" },
          paymentAttempt: { status: "SUCCEEDED" },
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }
      )
    );

    const onSimulated = vi.fn().mockResolvedValue(undefined);

    render(
      <SandboxSimulatorBox
        orderCode="LMN-20261215-TEST03"
        paymentCode="PAY-TEST-003"
        expectedAmount={299000}
        orderToken="order-token-ok"
        onSimulated={onSimulated}
      />
    );

    fireEvent.click(
      screen.getByRole("button", { name: /Mô phỏng Thành công \(PAID\)/i })
    );

    await waitFor(() => {
      expect(onSimulated).toHaveBeenCalledWith("SUCCESS");
    });

    const callInit = fetchSpy.mock.calls[0]?.[1] as RequestInit;
    expect((callInit.headers as Record<string, string>)["X-Order-Token"]).toBe(
      "order-token-ok"
    );
  });
});
