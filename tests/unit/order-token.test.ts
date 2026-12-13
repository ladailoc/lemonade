import { describe, expect, it } from "vitest";
import {
  getOrderToken,
  getOrderTokenStorageKey,
  removeOrderToken,
  setOrderToken,
} from "@/lib/order-token";

describe("order-token sessionStorage helpers (BR-ORDER-08 / TC49 / TC50)", () => {
  it("stores and retrieves orderAccessToken strictly in sessionStorage keyed by orderCode", () => {
    const code = "LMN-20261213-A1B2C3";
    const token = "a".repeat(64);

    setOrderToken(code, token);

    expect(getOrderToken(code)).toBe(token);
    expect(window.sessionStorage.getItem(getOrderTokenStorageKey(code))).toBe(token);
    expect(window.localStorage.getItem(getOrderTokenStorageKey(code))).toBeNull();
  });

  it("removes token cleanly without affecting other orders", () => {
    setOrderToken("LMN-1", "tok1");
    setOrderToken("LMN-2", "tok2");

    removeOrderToken("LMN-1");

    expect(getOrderToken("LMN-1")).toBeNull();
    expect(getOrderToken("LMN-2")).toBe("tok2");
  });
});
