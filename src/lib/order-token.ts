const ORDER_TOKEN_PREFIX = "lemonade_order_token_";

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

export function getOrderTokenStorageKey(orderCode: string): string {
  return `${ORDER_TOKEN_PREFIX}${orderCode.trim()}`;
}

/**
 * Retrieve tab-scoped X-Order-Token from sessionStorage (never URL query or localStorage).
 */
export function getOrderToken(orderCode: string): string | null {
  const storage = getSessionStorageSafe();
  if (!storage || !orderCode.trim()) {
    return null;
  }
  return storage.getItem(getOrderTokenStorageKey(orderCode));
}

/**
 * Store orderAccessToken in tab-scoped sessionStorage.
 */
export function setOrderToken(orderCode: string, token: string): void {
  const storage = getSessionStorageSafe();
  if (!storage || !orderCode.trim() || !token.trim()) {
    return;
  }
  storage.setItem(getOrderTokenStorageKey(orderCode), token.trim());
}

/**
 * Remove orderAccessToken for a given orderCode from sessionStorage.
 */
export function removeOrderToken(orderCode: string): void {
  const storage = getSessionStorageSafe();
  if (!storage || !orderCode.trim()) {
    return;
  }
  storage.removeItem(getOrderTokenStorageKey(orderCode));
}
