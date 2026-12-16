"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import {
  addWishlistItem,
  ApiError,
  fetchWishlist,
  mergeWishlist,
  removeWishlistItem,
} from "@/lib/api-client";
import type { ProductSummary } from "@/types/api";

export const GUEST_WISHLIST_STORAGE_KEY = "lemonade_guest_wishlist";
export const MAX_GUEST_WISHLIST_ITEMS = 50;

export function sanitizeWishlistIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (typeof item !== "string") continue;
    const trimmed = item.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    out.push(trimmed);
    if (out.length >= MAX_GUEST_WISHLIST_ITEMS) break;
  }
  return out;
}

export function readGuestWishlist(): string[] {
  if (typeof window === "undefined") {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(GUEST_WISHLIST_STORAGE_KEY);
    if (!raw) return [];
    return sanitizeWishlistIds(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function writeGuestWishlist(ids: string[]): string[] {
  const clean = sanitizeWishlistIds(ids);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(
        GUEST_WISHLIST_STORAGE_KEY,
        JSON.stringify(clean)
      );
    } catch {
      // Ignore storage quota errors gracefully
    }
  }
  return clean;
}

export function clearGuestWishlist(): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.removeItem(GUEST_WISHLIST_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function toggleWishlistIdList(
  current: string[],
  productId: string
): { ids: string[]; added: boolean } {
  const cleanId = productId.trim();
  if (!cleanId) return { ids: current, added: false };
  const exists = current.includes(cleanId);
  if (exists) {
    return {
      ids: current.filter((id) => id !== cleanId),
      added: false,
    };
  }
  return {
    ids: sanitizeWishlistIds([cleanId, ...current]),
    added: true,
  };
}

export interface WishlistContextValue {
  wishlistIds: string[];
  wishlistProducts: ProductSummary[];
  count: number;
  isLoading: boolean;
  error: string | null;
  isWishlisted: (productId: string) => boolean;
  toggleWishlist: (productId: string) => Promise<boolean>;
  removeFromWishlist: (productId: string) => Promise<void>;
  refreshWishlist: () => Promise<void>;
}

const WishlistContext = createContext<WishlistContextValue | null>(null);

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const { user, isLoading: authLoading } = useAuth();
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [wishlistProducts, setWishlistProducts] = useState<ProductSummary[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const prevUserIdRef = useRef<string | null>(null);
  const requestSeqRef = useRef(0);

  const loadAccountWishlist = useCallback(async (seq: number) => {
    try {
      const res = await fetchWishlist();
      if (requestSeqRef.current !== seq) return;
      setWishlistProducts(res.items);
      setWishlistIds(res.items.map((p) => p.id));
      setError(null);
    } catch (err) {
      if (requestSeqRef.current !== seq) return;
      setError(
        err instanceof ApiError
          ? err.message
          : "Không thể tải danh sách yêu thích lúc này."
      );
    } finally {
      if (requestSeqRef.current === seq) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;

    const seq = ++requestSeqRef.current;

    if (!user) {
      // Immediately clear previous user's items on logout / unauthenticated state (TC128)
      if (prevUserIdRef.current !== null) {
        setWishlistIds([]);
        setWishlistProducts([]);
      }
      prevUserIdRef.current = null;
      const guestIds = readGuestWishlist();
      setWishlistIds(guestIds);
      setWishlistProducts([]);
      setError(null);
      setIsLoading(false);
      return;
    }

    const isUserChange = prevUserIdRef.current !== user.id;
    prevUserIdRef.current = user.id;

    if (isUserChange) {
      // Reset immediately before async fetch so User B never sees User A's items (TC128)
      setWishlistIds([]);
      setWishlistProducts([]);
    }

    setIsLoading(true);
    setError(null);

    const guestIds = readGuestWishlist();

    (async () => {
      if (guestIds.length > 0) {
        try {
          await mergeWishlist(guestIds);
          if (requestSeqRef.current !== seq) return;
          clearGuestWishlist();
        } catch {
          // Keep loading canonical server wishlist even if merge fails transiently
        }
      }
      await loadAccountWishlist(seq);
    })();
  }, [authLoading, user, loadAccountWishlist]);

  const refreshWishlist = useCallback(async () => {
    if (!user) {
      setWishlistIds(readGuestWishlist());
      setWishlistProducts([]);
      return;
    }
    const seq = ++requestSeqRef.current;
    setIsLoading(true);
    await loadAccountWishlist(seq);
  }, [user, loadAccountWishlist]);

  const isWishlisted = useCallback(
    (productId: string) => wishlistIds.includes(productId),
    [wishlistIds]
  );

  const toggleWishlist = useCallback(
    async (productId: string): Promise<boolean> => {
      const cleanId = productId.trim();
      if (!cleanId) return false;

      if (!user) {
        const current = readGuestWishlist();
        const { ids, added } = toggleWishlistIdList(current, cleanId);
        writeGuestWishlist(ids);
        setWishlistIds(ids);
        setError(null);
        return added;
      }

      const wasSaved = wishlistIds.includes(cleanId);
      const prevIds = wishlistIds;
      const prevProducts = wishlistProducts;
      const nextIds = wasSaved
        ? prevIds.filter((id) => id !== cleanId)
        : sanitizeWishlistIds([cleanId, ...prevIds]);

      setWishlistIds(nextIds);
      if (wasSaved) {
        setWishlistProducts((curr) => curr.filter((p) => p.id !== cleanId));
      }
      setError(null);

      try {
        if (wasSaved) {
          await removeWishlistItem(cleanId);
          return false;
        } else {
          await addWishlistItem(cleanId);
          // Sync full product list silently so /account/wishlist stays canonical
          const seq = ++requestSeqRef.current;
          fetchWishlist()
            .then((res) => {
              if (requestSeqRef.current === seq) {
                setWishlistProducts(res.items);
                setWishlistIds(res.items.map((p) => p.id));
              }
            })
            .catch(() => {
              // Keep optimistic id state if background refresh fails
            });
          return true;
        }
      } catch (err) {
        setWishlistIds(prevIds);
        setWishlistProducts(prevProducts);
        setError(
          err instanceof ApiError
            ? err.message
            : "Không thể cập nhật danh sách yêu thích."
        );
        return wasSaved;
      }
    },
    [user, wishlistIds, wishlistProducts]
  );

  const removeFromWishlist = useCallback(
    async (productId: string): Promise<void> => {
      if (!wishlistIds.includes(productId)) return;
      await toggleWishlist(productId);
    },
    [wishlistIds, toggleWishlist]
  );

  const value = useMemo<WishlistContextValue>(
    () => ({
      wishlistIds,
      wishlistProducts,
      count: wishlistIds.length,
      isLoading,
      error,
      isWishlisted,
      toggleWishlist,
      removeFromWishlist,
      refreshWishlist,
    }),
    [
      wishlistIds,
      wishlistProducts,
      isLoading,
      error,
      isWishlisted,
      toggleWishlist,
      removeFromWishlist,
      refreshWishlist,
    ]
  );

  return (
    <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>
  );
}

export function useWishlist(): WishlistContextValue {
  const ctx = useContext(WishlistContext);
  if (!ctx) {
    throw new Error("useWishlist must be used inside WishlistProvider");
  }
  return ctx;
}
