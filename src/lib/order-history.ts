import type {
  OrderHistoryStatusItem,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
} from "@/types/api";

const ORDER_HISTORY_STORAGE_KEY = "lemonade_order_history";
const MAX_LOCAL_ORDER_HISTORY = 20;

export interface LocalOrderHistoryEntry {
  orderCode: string;
  createdAt: string;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  itemCount?: number;
  firstItemName?: string | null;
}

function getLocalStorageSafe(): Storage | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * Strictly sanitize persisted entry so zero PII (no name, phone, email, address, or token)
 * is ever written to localStorage (BR-CART-01 / security-design.md).
 */
function sanitizeHistoryEntry(entry: LocalOrderHistoryEntry): LocalOrderHistoryEntry | null {
  const orderCode = typeof entry.orderCode === "string" ? entry.orderCode.trim().toUpperCase() : "";
  if (!orderCode) return null;

  return {
    orderCode,
    createdAt: String(entry.createdAt || ""),
    totalAmount: Number(entry.totalAmount) || 0,
    paymentMethod: entry.paymentMethod,
    orderStatus: entry.orderStatus,
    paymentStatus: entry.paymentStatus,
    ...(typeof entry.itemCount === "number" ? { itemCount: entry.itemCount } : {}),
    ...(entry.firstItemName ? { firstItemName: String(entry.firstItemName) } : {}),
  };
}

function writeHistoryList(entries: LocalOrderHistoryEntry[]): void {
  const storage = getLocalStorageSafe();
  if (!storage) return;
  try {
    storage.setItem(
      ORDER_HISTORY_STORAGE_KEY,
      JSON.stringify(entries.slice(0, MAX_LOCAL_ORDER_HISTORY))
    );
  } catch {
    // Ignore storage quota / privacy mode errors cleanly
  }
}

export function getLocalOrderHistory(): LocalOrderHistoryEntry[] {
  const storage = getLocalStorageSafe();
  if (!storage) return [];
  try {
    const raw = storage.getItem(ORDER_HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) => sanitizeHistoryEntry(item as LocalOrderHistoryEntry))
      .filter((item): item is LocalOrderHistoryEntry => item !== null)
      .slice(0, MAX_LOCAL_ORDER_HISTORY);
  } catch {
    return [];
  }
}

export function saveOrderToHistory(entry: LocalOrderHistoryEntry): void {
  const clean = sanitizeHistoryEntry(entry);
  if (!clean) return;
  const current = getLocalOrderHistory();
  const filtered = current.filter((item) => item.orderCode !== clean.orderCode);
  writeHistoryList([clean, ...filtered]);
}

export function updateOrderHistoryStatuses(
  summaries: OrderHistoryStatusItem[]
): LocalOrderHistoryEntry[] {
  const current = getLocalOrderHistory();
  if (current.length === 0 || summaries.length === 0) {
    return current;
  }

  const byCode = new Map(
    summaries.map((item) => [item.orderCode.trim().toUpperCase(), item])
  );

  const merged = current.map((entry) => {
    const latest = byCode.get(entry.orderCode);
    if (!latest) return entry;
    return {
      ...entry,
      createdAt: latest.createdAt,
      totalAmount: latest.totalAmount,
      paymentMethod: latest.paymentMethod,
      orderStatus: latest.orderStatus,
      paymentStatus: latest.paymentStatus,
      itemCount: latest.itemCount,
      firstItemName: latest.firstItemName,
    };
  });

  writeHistoryList(merged);
  return merged;
}

export function removeOrderFromHistory(orderCode: string): LocalOrderHistoryEntry[] {
  const normalized = orderCode.trim().toUpperCase();
  const next = getLocalOrderHistory().filter((item) => item.orderCode !== normalized);
  writeHistoryList(next);
  return next;
}

export function clearLocalOrderHistory(): void {
  const storage = getLocalStorageSafe();
  if (!storage) return;
  try {
    storage.removeItem(ORDER_HISTORY_STORAGE_KEY);
  } catch {
    // Ignore
  }
}
