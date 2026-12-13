"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  type CartStoredItem,
  MAX_LINE_QUANTITY,
  sanitizeStoredItem,
} from "./buy-now-store";

export const CART_STORAGE_KEY = "lemonade_cart";
export const MAX_CART_LINES = 30;

export type { CartStoredItem };

export function isSameCartLine(
  a: Pick<CartStoredItem, "productId" | "variantId">,
  b: Pick<CartStoredItem, "productId" | "variantId">
): boolean {
  return a.productId === b.productId && (a.variantId ?? null) === (b.variantId ?? null);
}

/**
 * Pure helper to merge/add an item into cart lines enforcing BR-CART rules:
 * - Same (productId, variantId) merges quantity up to min(20, maxStock)
 * - Different variantId creates a separate line item
 * - Max 30 distinct cart lines
 * - Zero PII stored
 */
export function mergeCartItems(
  current: CartStoredItem[],
  incoming: CartStoredItem
): { items: CartStoredItem[]; error: string | null } {
  const cleanIncoming = sanitizeStoredItem(incoming);
  if (cleanIncoming.maxStock <= 0) {
    return { items: current, error: "Sản phẩm hiện đã hết hàng." };
  }

  const existingIndex = current.findIndex((line) => isSameCartLine(line, cleanIncoming));
  if (existingIndex >= 0) {
    const existing = current[existingIndex];
    const cap = Math.max(
      1,
      Math.min(MAX_LINE_QUANTITY, cleanIncoming.maxStock || existing.maxStock || MAX_LINE_QUANTITY)
    );
    const nextQty = Math.min(cap, existing.quantity + cleanIncoming.quantity);
    const updatedLine: CartStoredItem = sanitizeStoredItem({
      ...existing,
      ...cleanIncoming,
      quantity: nextQty,
    });
    const next = [...current];
    next[existingIndex] = updatedLine;
    return {
      items: next,
      error:
        existing.quantity + cleanIncoming.quantity > cap
          ? `Số lượng tối đa cho sản phẩm này là ${cap}.`
          : null,
    };
  }

  if (current.length >= MAX_CART_LINES) {
    return {
      items: current,
      error: `Giỏ hàng tối đa ${MAX_CART_LINES} dòng sản phẩm khác nhau.`,
    };
  }

  return {
    items: [...current, cleanIncoming],
    error: null,
  };
}

export function updateCartLineQuantity(
  current: CartStoredItem[],
  productId: string,
  variantId: string | null,
  quantity: number
): CartStoredItem[] {
  return current.map((line) => {
    if (!isSameCartLine(line, { productId, variantId })) {
      return line;
    }
    const cap = Math.max(1, Math.min(MAX_LINE_QUANTITY, line.maxStock || MAX_LINE_QUANTITY));
    const clamped = Math.max(1, Math.min(cap, Math.floor(quantity)));
    return sanitizeStoredItem({ ...line, quantity: clamped });
  });
}

export function removeCartLine(
  current: CartStoredItem[],
  productId: string,
  variantId: string | null
): CartStoredItem[] {
  return current.filter((line) => !isSameCartLine(line, { productId, variantId }));
}

export function readCartFromStorage(): CartStoredItem[] {
  if (typeof window === "undefined") {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((x) => x && typeof x.productId === "string")
      .slice(0, MAX_CART_LINES)
      .map((x) => sanitizeStoredItem(x as CartStoredItem));
  } catch {
    return [];
  }
}

export function writeCartToStorage(items: CartStoredItem[]): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    const sanitized = items.slice(0, MAX_CART_LINES).map(sanitizeStoredItem);
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(sanitized));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

interface CartContextValue {
  items: CartStoredItem[];
  isHydrated: boolean;
  isDrawerOpen: boolean;
  totalQuantity: number;
  subtotal: number;
  cartNotice: string | null;
  openDrawer: () => void;
  closeDrawer: () => void;
  clearNotice: () => void;
  addItem: (item: CartStoredItem, openCartDrawer?: boolean) => { ok: boolean; error: string | null };
  updateQuantity: (productId: string, variantId: string | null, quantity: number) => void;
  removeItem: (productId: string, variantId: string | null) => void;
  syncFromValidated: (
    updates: Array<{
      productId: string;
      variantId: string | null;
      unitPrice: number;
      availableStock: number;
      productName: string;
      variantName: string | null;
      thumbnailUrl: string;
    }>
  ) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartStoredItem[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [cartNotice, setCartNotice] = useState<string | null>(null);

  useEffect(() => {
    setItems(readCartFromStorage());
    setIsHydrated(true);

    const handleStorage = (event: StorageEvent) => {
      if (event.key === CART_STORAGE_KEY) {
        setItems(readCartFromStorage());
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const persist = useCallback((next: CartStoredItem[]) => {
    setItems(next);
    writeCartToStorage(next);
  }, []);

  const addItem = useCallback(
    (incoming: CartStoredItem, openCartDrawer = true) => {
      const current = readCartFromStorage();
      const { items: next, error } = mergeCartItems(current, incoming);
      if (next !== current) {
        persist(next);
      }
      setCartNotice(error);
      if (openCartDrawer && next.length > 0) {
        setIsDrawerOpen(true);
      }
      return { ok: !error || next !== current, error };
    },
    [persist]
  );

  const updateQuantity = useCallback(
    (productId: string, variantId: string | null, quantity: number) => {
      const next = updateCartLineQuantity(readCartFromStorage(), productId, variantId, quantity);
      persist(next);
      setCartNotice(null);
    },
    [persist]
  );

  const removeItem = useCallback(
    (productId: string, variantId: string | null) => {
      const next = removeCartLine(readCartFromStorage(), productId, variantId);
      persist(next);
      setCartNotice(null);
    },
    [persist]
  );

  const syncFromValidated = useCallback(
    (
      updates: Array<{
        productId: string;
        variantId: string | null;
        unitPrice: number;
        availableStock: number;
        productName: string;
        variantName: string | null;
        thumbnailUrl: string;
      }>
    ) => {
      const current = readCartFromStorage();
      const next = current.map((line) => {
        const match = updates.find((u) => isSameCartLine(u, line));
        if (!match) return line;
        return sanitizeStoredItem({
          ...line,
          snapshotPrice: match.unitPrice,
          maxStock: match.availableStock,
          name: match.productName || line.name,
          variantName: match.variantName,
          thumbnailUrl: match.thumbnailUrl || line.thumbnailUrl,
        });
      });
      persist(next);
    },
    [persist]
  );

  const clearCart = useCallback(() => {
    persist([]);
    setCartNotice(null);
  }, [persist]);

  const totalQuantity = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.snapshotPrice * item.quantity, 0),
    [items]
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      isHydrated,
      isDrawerOpen,
      totalQuantity,
      subtotal,
      cartNotice,
      openDrawer: () => setIsDrawerOpen(true),
      closeDrawer: () => setIsDrawerOpen(false),
      clearNotice: () => setCartNotice(null),
      addItem,
      updateQuantity,
      removeItem,
      syncFromValidated,
      clearCart,
    }),
    [
      items,
      isHydrated,
      isDrawerOpen,
      totalQuantity,
      subtotal,
      cartNotice,
      addItem,
      updateQuantity,
      removeItem,
      syncFromValidated,
      clearCart,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return ctx;
}
