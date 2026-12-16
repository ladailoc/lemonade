import { beforeEach, describe, expect, it } from "vitest";
import {
  clearRecentlyViewed,
  filterActiveRecentlyViewed,
  getRecentlyViewed,
  MAX_RECENTLY_VIEWED,
  recordRecentlyViewed,
} from "@/lib/recently-viewed";
import {
  clearGuestWishlist,
  readGuestWishlist,
  toggleWishlistIdList,
  writeGuestWishlist,
} from "@/store/wishlist-context";
import type { ProductSummary } from "@/types/api";

function makeProduct(id: string, slug: string): ProductSummary {
  return {
    id,
    slug,
    sku: `SKU-${id}`,
    name: `Product ${id}`,
    brand: "LEMONADE",
    shortDescription: "Mô tả ngắn",
    thumbnailUrl: `/images/products/${slug}.jpg`,
    price: 299000,
    compareAtPrice: null,
    hasVariants: false,
    totalStock: 10,
    isFeatured: false,
    isNew: true,
    category: { id: "cat-1", name: "Son môi", slug: "son-moi" },
  };
}

describe("Recently Viewed & Wishlist storage helpers (TC127-TC129)", () => {
  beforeEach(() => {
    clearRecentlyViewed();
    clearGuestWishlist();
  });

  it("TC129: caps recently viewed at 12, strips unknown/PII keys, deduplicates, and filters inactive products", () => {
    for (let i = 1; i <= 15; i += 1) {
      recordRecentlyViewed({
        id: `p-${i}`,
        slug: `slug-${i}`,
        ...({ customerPhone: "0912345678", email: "leak@example.com" } as Record<string, string>),
      } as { id: string; slug: string });
    }

    const stored = getRecentlyViewed();
    expect(stored).toHaveLength(MAX_RECENTLY_VIEWED);
    expect(stored[0]).toEqual({ id: "p-15", slug: "slug-15" });
    expect(Object.keys(stored[0])).toEqual(["id", "slug"]);

    // Deduplicate re-viewed product to front
    const reViewed = recordRecentlyViewed({ id: "p-10", slug: "slug-10" });
    expect(reViewed).toHaveLength(MAX_RECENTLY_VIEWED);
    expect(reViewed[0]).toEqual({ id: "p-10", slug: "slug-10" });

    // Filters out inactive / excluded products
    const active = [makeProduct("p-10", "slug-10"), makeProduct("p-14", "slug-14")];
    const filtered = filterActiveRecentlyViewed(reViewed, active, "p-10");
    expect(filtered.map((p) => p.id)).toEqual(["p-14"]);
  });

  it("TC127/TC128: guest wishlist sanitizes duplicates, toggles cleanly, and clears cleanly", () => {
    const written = writeGuestWishlist(["id-1", "id-1", " id-2 ", ""]);
    expect(written).toEqual(["id-1", "id-2"]);
    expect(readGuestWishlist()).toEqual(["id-1", "id-2"]);

    const added = toggleWishlistIdList(written, "id-3");
    expect(added.added).toBe(true);
    expect(added.ids).toEqual(["id-3", "id-1", "id-2"]);

    const removed = toggleWishlistIdList(added.ids, "id-1");
    expect(removed.added).toBe(false);
    expect(removed.ids).toEqual(["id-3", "id-2"]);

    clearGuestWishlist();
    expect(readGuestWishlist()).toEqual([]);
  });
});
