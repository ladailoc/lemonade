const SELECTED_COUPON_KEY = "lemonade_selected_coupon";

export function getSelectedCouponCode(): string {
  if (typeof window === "undefined") return "";
  try {
    return window.sessionStorage.getItem(SELECTED_COUPON_KEY)?.trim().toUpperCase() || "";
  } catch {
    return "";
  }
}

export function setSelectedCouponCode(code: string): void {
  if (typeof window === "undefined") return;
  try {
    const clean = code.trim().toUpperCase();
    if (clean) {
      window.sessionStorage.setItem(SELECTED_COUPON_KEY, clean);
    } else {
      window.sessionStorage.removeItem(SELECTED_COUPON_KEY);
    }
  } catch {
    // Ignore storage errors gracefully
  }
}

export function clearSelectedCouponCode(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(SELECTED_COUPON_KEY);
  } catch {
    // Ignore storage errors gracefully
  }
}
