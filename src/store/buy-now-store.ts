export const BUY_NOW_STORAGE_KEY = "lemonade_buy_now_session";

export interface CartStoredItem {
  productId: string;
  variantId: string | null;
  quantity: number;
  snapshotPrice: number;
  name: string;
  slug: string;
  variantName: string | null;
  thumbnailUrl: string;
  maxStock: number;
}

export const MAX_LINE_QUANTITY = 20;

/**
 * Strip any unexpected fields (especially PII) before persisting cart/buy-now items.
 */
export function sanitizeStoredItem(item: CartStoredItem): CartStoredItem {
  const maxAllowed = Math.max(1, Math.min(MAX_LINE_QUANTITY, item.maxStock || MAX_LINE_QUANTITY));
  const clampedQty = Math.max(1, Math.min(maxAllowed, Math.floor(item.quantity || 1)));
  return {
    productId: String(item.productId),
    variantId: item.variantId ? String(item.variantId) : null,
    quantity: clampedQty,
    snapshotPrice: Math.max(0, Math.round(item.snapshotPrice || 0)),
    name: String(item.name || ""),
    slug: String(item.slug || ""),
    variantName: item.variantName ? String(item.variantName) : null,
    thumbnailUrl: String(item.thumbnailUrl || ""),
    maxStock: Math.max(0, Math.floor(item.maxStock ?? MAX_LINE_QUANTITY)),
  };
}

function getSessionStorageSafe(): Storage | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

/**
 * Save single-item isolated Buy Now session in sessionStorage.
 * NEVER touches localStorage["lemonade_cart"] (BR-CART-15 / TC52).
 */
export function setBuyNowItem(item: CartStoredItem): CartStoredItem {
  const clean = sanitizeStoredItem(item);
  const storage = getSessionStorageSafe();
  if (storage) {
    storage.setItem(BUY_NOW_STORAGE_KEY, JSON.stringify(clean));
  }
  return clean;
}

export function getBuyNowItem(): CartStoredItem | null {
  const storage = getSessionStorageSafe();
  if (!storage) {
    return null;
  }
  const raw = storage.getItem(BUY_NOW_STORAGE_KEY);
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as CartStoredItem;
    if (!parsed || !parsed.productId) {
      return null;
    }
    return sanitizeStoredItem(parsed);
  } catch {
    return null;
  }
}

export function clearBuyNowItem(): void {
  const storage = getSessionStorageSafe();
  if (storage) {
    storage.removeItem(BUY_NOW_STORAGE_KEY);
  }
}
