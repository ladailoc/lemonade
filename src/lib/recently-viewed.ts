import type { ProductSummary } from "@/types/api";

export const RECENTLY_VIEWED_STORAGE_KEY = "lemonade_recently_viewed";
export const MAX_RECENTLY_VIEWED = 12;

export interface RecentlyViewedEntry {
  id: string;
  slug: string;
}

/**
 * Strips any unexpected fields so only lightweight { id, slug } is persisted (zero PII).
 */
export function sanitizeRecentlyViewedEntry(
  raw: unknown
): RecentlyViewedEntry | null {
  if (!raw || typeof raw !== "object") return null;
  const candidate = raw as Record<string, unknown>;
  const id = typeof candidate.id === "string" ? candidate.id.trim() : "";
  const slug = typeof candidate.slug === "string" ? candidate.slug.trim() : "";
  if (!id || !slug) return null;
  return { id, slug };
}

export function getRecentlyViewed(): RecentlyViewedEntry[] {
  if (typeof window === "undefined") {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(RECENTLY_VIEWED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const deduped: RecentlyViewedEntry[] = [];
    const seenIds = new Set<string>();
    for (const item of parsed) {
      const clean = sanitizeRecentlyViewedEntry(item);
      if (!clean || seenIds.has(clean.id)) continue;
      seenIds.add(clean.id);
      deduped.push(clean);
      if (deduped.length >= MAX_RECENTLY_VIEWED) break;
    }
    return deduped;
  } catch {
    return [];
  }
}

export function recordRecentlyViewed(
  entry: RecentlyViewedEntry
): RecentlyViewedEntry[] {
  const clean = sanitizeRecentlyViewedEntry(entry);
  if (!clean) {
    return getRecentlyViewed();
  }
  const current = getRecentlyViewed();
  const next = [
    clean,
    ...current.filter((item) => item.id !== clean.id && item.slug !== clean.slug),
  ].slice(0, MAX_RECENTLY_VIEWED);

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(
        RECENTLY_VIEWED_STORAGE_KEY,
        JSON.stringify(next)
      );
    } catch {
      // Ignore storage quota errors gracefully
    }
  }
  return next;
}

export function clearRecentlyViewed(): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.removeItem(RECENTLY_VIEWED_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

/**
 * Resolves stored { id, slug } entries against live active products,
 * preserving recency order and filtering out inactive or excluded products.
 */
export function filterActiveRecentlyViewed(
  entries: RecentlyViewedEntry[],
  activeProducts: ProductSummary[],
  excludeProductId?: string
): ProductSummary[] {
  if (entries.length === 0 || activeProducts.length === 0) {
    return [];
  }
  const byId = new Map<string, ProductSummary>();
  const bySlug = new Map<string, ProductSummary>();
  for (const product of activeProducts) {
    byId.set(product.id, product);
    bySlug.set(product.slug, product);
  }

  const resolved: ProductSummary[] = [];
  const seen = new Set<string>();

  for (const entry of entries) {
    if (excludeProductId && entry.id === excludeProductId) continue;
    const matched = byId.get(entry.id) ?? bySlug.get(entry.slug);
    if (!matched || matched.id === excludeProductId || seen.has(matched.id)) {
      continue;
    }
    seen.add(matched.id);
    resolved.push(matched);
    if (resolved.length >= MAX_RECENTLY_VIEWED) break;
  }

  return resolved;
}
