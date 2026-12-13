import { beforeEach, describe, expect, it } from "vitest";
import {
  clearLocalOrderHistory,
  getLocalOrderHistory,
  type LocalOrderHistoryEntry,
  removeOrderFromHistory,
  saveOrderToHistory,
  updateOrderHistoryStatuses,
} from "@/lib/order-history";
import { trackByOrderCodeSchema, trackByPhoneSchema } from "@/lib/validators";

describe("order-history localStorage helpers (Zero-PII)", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("persists order summaries without any PII fields and deduplicates by orderCode", () => {
    const dirtyEntry = {
      orderCode: "lmn-20261214-aaaaaa",
      createdAt: "2026-12-14T00:00:00.000Z",
      totalAmount: 299000,
      paymentMethod: "COD",
      orderStatus: "PLACED",
      paymentStatus: "UNPAID",
      itemCount: 1,
      firstItemName: "Son Kem Lì Peach Butter",
      customerName: "Nguyễn Văn A",
      customerPhone: "0912345678",
      customerEmail: "nguyenvana@example.com",
      addressDetail: "123 Lê Lợi",
      orderAccessToken: "secret-token",
    } as LocalOrderHistoryEntry & Record<string, unknown>;

    saveOrderToHistory(dirtyEntry);
    saveOrderToHistory({
      ...dirtyEntry,
      orderStatus: "COMPLETED",
    });

    const raw = window.localStorage.getItem("lemonade_order_history") ?? "";
    expect(raw).not.toContain("Nguyễn Văn A");
    expect(raw).not.toContain("0912345678");
    expect(raw).not.toContain("nguyenvana@example.com");
    expect(raw).not.toContain("123 Lê Lợi");
    expect(raw).not.toContain("secret-token");

    const list = getLocalOrderHistory();
    expect(list).toHaveLength(1);
    expect(list[0]?.orderCode).toBe("LMN-20261214-AAAAAA");
    expect(list[0]?.orderStatus).toBe("COMPLETED");
  });

  it("caps history at 20 items and updates statuses from server summaries", () => {
    for (let i = 1; i <= 25; i += 1) {
      saveOrderToHistory({
        orderCode: `LMN-20261214-${String(i).padStart(6, "0")}`,
        createdAt: "2026-12-14T00:00:00.000Z",
        totalAmount: 100000 + i,
        paymentMethod: "BANK_TRANSFER",
        orderStatus: "PENDING_PAYMENT",
        paymentStatus: "PENDING",
      });
    }

    expect(getLocalOrderHistory()).toHaveLength(20);

    const updated = updateOrderHistoryStatuses([
      {
        orderCode: "LMN-20261214-000025",
        orderStatus: "PLACED",
        paymentStatus: "PAID",
        paymentMethod: "BANK_TRANSFER",
        totalAmount: 100025,
        createdAt: "2026-12-14T00:00:00.000Z",
        itemCount: 2,
        firstItemName: "Phấn Nước Cushion",
      },
    ]);

    expect(updated[0]?.orderStatus).toBe("PLACED");
    expect(updated[0]?.paymentStatus).toBe("PAID");
    expect(updated[0]?.itemCount).toBe(2);

    const afterRemove = removeOrderFromHistory("LMN-20261214-000025");
    expect(afterRemove).toHaveLength(19);

    clearLocalOrderHistory();
    expect(getLocalOrderHistory()).toEqual([]);
  });
});

describe("trackByOrderCodeSchema and trackByPhoneSchema", () => {
  it("accepts orderCode alone or orderCode + valid phone", () => {
    const codeOnly = trackByOrderCodeSchema.safeParse({
      orderCode: "LMN-20261214-A1B2C3",
      phone: "",
    });
    expect(codeOnly.success).toBe(true);
    if (codeOnly.success) {
      expect(codeOnly.data.phone).toBeUndefined();
    }

    const withPhone = trackByOrderCodeSchema.safeParse({
      orderCode: "LMN-20261214-A1B2C3",
      phone: "+84 355-608.016",
    });
    expect(withPhone.success).toBe(true);
    if (withPhone.success) {
      expect(withPhone.data.phone).toBe("0355608016");
    }

    const badPhone = trackByOrderCodeSchema.safeParse({
      orderCode: "LMN-20261214-A1B2C3",
      phone: "123",
    });
    expect(badPhone.success).toBe(false);
  });

  it("validates and normalizes phone-only lookups", () => {
    const ok = trackByPhoneSchema.safeParse({ phone: "+84 912 345 678" });
    expect(ok.success).toBe(true);
    if (ok.success) {
      expect(ok.data.phone).toBe("0912345678");
    }

    const bad = trackByPhoneSchema.safeParse({ phone: "abc" });
    expect(bad.success).toBe(false);
  });
});
