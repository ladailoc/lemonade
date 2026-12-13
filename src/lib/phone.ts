const VN_PHONE_REGEX = /^0(3|5|7|8|9)[0-9]{8}$/;

/**
 * Normalize Vietnamese mobile phone numbers per BR-ORDER-18:
 * - Strip spaces, '-', and '.'
 * - Convert leading '+84' or '84' to '0'
 */
export function normalizeVietnamesePhone(raw: string): string {
  const cleaned = raw.trim().replace(/[\s.-]+/g, "");
  if (cleaned.startsWith("+84")) {
    return `0${cleaned.slice(3)}`;
  }
  if (cleaned.startsWith("84") && cleaned.length >= 11) {
    return `0${cleaned.slice(2)}`;
  }
  return cleaned;
}

/**
 * Validate normalized Vietnamese mobile phone against ^0(3|5|7|8|9)[0-9]{8}$.
 */
export function isValidVietnamesePhone(raw: string): boolean {
  const normalized = normalizeVietnamesePhone(raw);
  return VN_PHONE_REGEX.test(normalized);
}
