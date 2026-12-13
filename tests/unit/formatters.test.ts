import { describe, expect, it } from "vitest";
import { computeShippingFee, formatCountdown, formatVnd } from "@/lib/formatters";

describe("formatVnd", () => {
  it("formats integer VND prices with dot grouping and đ suffix", () => {
    expect(formatVnd(299000)).toBe("299.000đ");
    expect(formatVnd(1500000)).toBe("1.500.000đ");
    expect(formatVnd(0)).toBe("0đ");
  });

  it("handles non-finite or fractional inputs safely by rounding to integer VND", () => {
    expect(formatVnd(Number.NaN)).toBe("0đ");
    expect(formatVnd(299000.4)).toBe("299.000đ");
  });
});

describe("computeShippingFee", () => {
  it("returns 30.000đ when subtotal is below 500.000đ", () => {
    expect(computeShippingFee(299000)).toBe(30000);
    expect(computeShippingFee(499999)).toBe(30000);
  });

  it("returns 0đ (free shipping) when subtotal >= 500.000đ", () => {
    expect(computeShippingFee(500000)).toBe(0);
    expect(computeShippingFee(750000)).toBe(0);
  });

  it("returns 0đ when subtotal <= 0", () => {
    expect(computeShippingFee(0)).toBe(0);
    expect(computeShippingFee(-1000)).toBe(0);
  });
});

describe("formatCountdown", () => {
  it("formats remaining seconds into MM:SS", () => {
    expect(formatCountdown(900)).toBe("15:00");
    expect(formatCountdown(65)).toBe("01:05");
    expect(formatCountdown(0)).toBe("00:00");
    expect(formatCountdown(-5)).toBe("00:00");
  });
});
