import { describe, expect, it } from "vitest";
import { isValidVietnamesePhone, normalizeVietnamesePhone } from "@/lib/phone";
import { checkoutFormSchema, validatePriceRange } from "@/lib/validators";

describe("Vietnamese phone normalization and validation (BR-ORDER-18)", () => {
  it("normalizes +84, 84, spaces, hyphens, and dots to 0xxxxxxxxx", () => {
    expect(normalizeVietnamesePhone("+84 912-345.678")).toBe("0912345678");
    expect(normalizeVietnamesePhone("84355608016")).toBe("0355608016");
    expect(normalizeVietnamesePhone("0912 345 678")).toBe("0912345678");
  });

  it("validates Vietnamese phone prefixes (mobile, landline, and other valid 10-11 digit numbers)", () => {
    expect(isValidVietnamesePhone("0355608016")).toBe(true);
    expect(isValidVietnamesePhone("+84 912-345.678")).toBe(true);
    expect(isValidVietnamesePhone("0701234567")).toBe(true);
    expect(isValidVietnamesePhone("0812345678")).toBe(true);
    expect(isValidVietnamesePhone("0561234567")).toBe(true);
    expect(isValidVietnamesePhone("0123456789")).toBe(true);
    expect(isValidVietnamesePhone("02838123456")).toBe(true);
  });

  it("rejects invalid prefixes and wrong lengths", () => {
    expect(isValidVietnamesePhone("0012345678")).toBe(false);
    expect(isValidVietnamesePhone("091234567")).toBe(false);
    expect(isValidVietnamesePhone("091234567890")).toBe(false);
    expect(isValidVietnamesePhone("abc")).toBe(false);
  });
});

describe("checkoutFormSchema", () => {
  it("validates and transforms a valid checkout payload", () => {
    const parsed = checkoutFormSchema.safeParse({
      customerName: "  Nguyễn Minh Thư  ",
      customerPhone: "+84 912-345.678",
      customerEmail: "thu@example.com",
      province: "TP. Hồ Chí Minh",
      addressDetail: "123 Lê Lợi, Phường Bến Thành, Quận 1",
      note: "Giao giờ hành chính",
      paymentMethod: "BANK_TRANSFER",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.customerName).toBe("Nguyễn Minh Thư");
      expect(parsed.data.customerPhone).toBe("0912345678");
    }
  });

  it("rejects invalid addressDetail shorter than 5 chars", () => {
    const parsed = checkoutFormSchema.safeParse({
      customerName: "Nguyễn Minh Thư",
      customerPhone: "0912345678",
      customerEmail: "",
      province: "Hà Nội",
      addressDetail: "123",
      paymentMethod: "COD",
    });
    expect(parsed.success).toBe(false);
  });
});

describe("validatePriceRange", () => {
  it("returns error when minPrice > maxPrice", () => {
    expect(validatePriceRange("400000", "200000")).toBe(
      "Giá tối thiểu không được lớn hơn giá tối đa"
    );
  });

  it("returns null for valid price ranges", () => {
    expect(validatePriceRange("100000", "350000")).toBeNull();
    expect(validatePriceRange("", "300000")).toBeNull();
    expect(validatePriceRange("", "")).toBeNull();
  });
});
