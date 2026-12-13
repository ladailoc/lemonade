/**
 * Format an integer VND currency amount (e.g., 299000 -> "299.000đ").
 */
export function formatVnd(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const formatted = new Intl.NumberFormat("vi-VN", {
    maximumFractionDigits: 0,
  }).format(safe);
  return `${formatted}đ`;
}

/**
 * Compute authoritative shipping fee matching backend pricing rule:
 * 30.000đ when subtotal > 0 and subtotal < 500.000đ; 0đ when subtotal >= 500.000đ or 0.
 */
export function computeShippingFee(
  subtotal: number,
  freeShipThreshold = 500000,
  standardFee = 30000
): number {
  if (!Number.isFinite(subtotal) || subtotal <= 0) {
    return 0;
  }
  return subtotal >= freeShipThreshold ? 0 : standardFee;
}

/**
 * Format remaining seconds into MM:SS for Sandbox payment countdown.
 */
export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

/**
 * Format ISO date string to readable Vietnamese date.
 */
export function formatViDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

/**
 * Format ISO datetime string to readable Vietnamese date & time.
 */
export function formatViDateTime(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return new Intl.DateTimeFormat("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}
