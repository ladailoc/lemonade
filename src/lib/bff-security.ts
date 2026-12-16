import path from "node:path";
import { NextResponse } from "next/server";

export const SESSION_COOKIE_NAME = "lemonade_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

export const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
} as const;

export function getBackendBaseUrl(): string {
  return (
    process.env.BACKEND_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "http://localhost:4000/api"
  ).replace(/\/+$/, "");
}

export function getSessionCookieOptions() {
  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
    secure: process.env.NODE_ENV === "production" && process.env.COOKIE_SECURE !== "false",
  };
}

export function getClearedSessionCookieOptions() {
  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge: 0,
    secure: process.env.NODE_ENV === "production" && process.env.COOKIE_SECURE !== "false",
  };
}

export function noStoreJson(body: unknown, status: number): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: NO_STORE_HEADERS,
  });
}

export function getAllowedOrigins(): Set<string> {
  const origins = new Set<string>();

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (siteUrl) {
    try {
      origins.add(new URL(siteUrl).origin);
    } catch {
      // Ignore invalid NEXT_PUBLIC_SITE_URL
    }
  }

  const vercelUrl = process.env.VERCEL_URL?.trim();
  if (vercelUrl) {
    try {
      const normalized = vercelUrl.startsWith("http") ? vercelUrl : `https://${vercelUrl}`;
      origins.add(new URL(normalized).origin);
    } catch {
      // Ignore invalid VERCEL_URL
    }
  }

  if (process.env.NODE_ENV !== "production") {
    origins.add("http://localhost:3000");
    origins.add("http://127.0.0.1:3000");
  }

  return origins;
}

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export type CsrfValidationResult =
  | { ok: true }
  | { ok: false; status: 403; code: "CSRF_ORIGIN_MISMATCH"; message: string };

export function validateCsrfOrigin(
  request: { method: string; headers: Headers },
  options: { force?: boolean } = {}
): CsrfValidationResult {
  const method = request.method.toUpperCase();
  if (!options.force && !MUTATING_METHODS.has(method)) {
    return { ok: true };
  }

  const originHeader = request.headers.get("origin")?.trim();
  const refererHeader = request.headers.get("referer")?.trim();

  let candidateOrigin: string | null = null;
  if (originHeader) {
    try {
      candidateOrigin = new URL(originHeader).origin;
    } catch {
      candidateOrigin = null;
    }
  } else if (refererHeader) {
    try {
      candidateOrigin = new URL(refererHeader).origin;
    } catch {
      candidateOrigin = null;
    }
  }

  const allowedOrigins = getAllowedOrigins();
  if (!candidateOrigin || !allowedOrigins.has(candidateOrigin)) {
    return {
      ok: false,
      status: 403,
      code: "CSRF_ORIGIN_MISMATCH",
      message: "Yêu cầu bị từ chối do không khớp nguồn gốc hợp lệ (CSRF).",
    };
  }

  return { ok: true };
}

export type ProxyPathValidationResult =
  | { ok: true; apiPath: string; backendSubpath: string }
  | { ok: false; status: 400; code: "INVALID_PROXY_PATH"; message: string };

const FORBIDDEN_RAW_PATH_PATTERN = /(\.\.|%2e|%2f|%5c|%00|\\|\0|\?|#|\/\/)/i;

export function hasUnsafePathSegment(segments?: string[]): boolean {
  if (!segments || segments.length === 0) return false;
  return segments.some(
    (seg) =>
      seg === "" ||
      seg === "." ||
      seg === ".." ||
      FORBIDDEN_RAW_PATH_PATTERN.test(seg)
  );
}

export function extractProxySubpathFromUrl(
  requestUrl: string,
  fallbackSegments?: string[]
): string {
  try {
    const pathname = new URL(requestUrl).pathname;
    const prefix = "/api/proxy";
    if (pathname.startsWith(prefix)) {
      return pathname.slice(prefix.length);
    }
  } catch {
    // Fall back to route segments if URL parsing fails
  }
  return fallbackSegments && fallbackSegments.length > 0
    ? `/${fallbackSegments.join("/")}`
    : "";
}

export function normalizeAndValidateProxyPath(
  rawSubpath: string
): ProxyPathValidationResult {
  if (!rawSubpath || rawSubpath.trim() === "" || rawSubpath === "/") {
    return {
      ok: false,
      status: 400,
      code: "INVALID_PROXY_PATH",
      message: "Đường dẫn proxy không hợp lệ.",
    };
  }

  const candidate = rawSubpath.startsWith("/") ? rawSubpath : `/${rawSubpath}`;
  if (FORBIDDEN_RAW_PATH_PATTERN.test(candidate)) {
    return {
      ok: false,
      status: 400,
      code: "INVALID_PROXY_PATH",
      message: "Đường dẫn proxy chứa ký tự hoặc chuỗi điều hướng không hợp lệ.",
    };
  }

  let decoded: string;
  try {
    decoded = decodeURIComponent(candidate);
  } catch {
    return {
      ok: false,
      status: 400,
      code: "INVALID_PROXY_PATH",
      message: "Đường dẫn proxy không thể giải mã hợp lệ.",
    };
  }

  if (FORBIDDEN_RAW_PATH_PATTERN.test(decoded)) {
    return {
      ok: false,
      status: 400,
      code: "INVALID_PROXY_PATH",
      message: "Đường dẫn proxy chứa ký tự hoặc chuỗi điều hướng không hợp lệ.",
    };
  }

  const normalized = path.posix.normalize(decoded);
  if (
    !normalized.startsWith("/") ||
    normalized === "/" ||
    normalized !== decoded ||
    normalized.includes("..") ||
    normalized.includes("//")
  ) {
    return {
      ok: false,
      status: 400,
      code: "INVALID_PROXY_PATH",
      message: "Đường dẫn proxy không hợp lệ sau khi chuẩn hóa.",
    };
  }

  return {
    ok: true,
    apiPath: `/api${normalized}`,
    backendSubpath: normalized,
  };
}

interface ProxyAllowlistRule {
  methods: readonly string[];
  pattern: RegExp;
  requiresAuth: boolean;
}

const UUID_PATTERN = "[0-9a-fA-F-]{36}";
const ORDER_CODE_PATTERN = "[A-Z0-9-]+";
const SLUG_PATTERN = "[a-z0-9-]+";

const PROXY_ALLOWLIST: readonly ProxyAllowlistRule[] = [
  // Account & Orders
  { methods: ["GET", "PATCH"], pattern: /^\/api\/account\/profile$/, requiresAuth: true },
  { methods: ["GET"], pattern: /^\/api\/account\/orders$/, requiresAuth: true },
  {
    methods: ["GET"],
    pattern: new RegExp(`^/api/account/orders/${ORDER_CODE_PATTERN}$`),
    requiresAuth: true,
  },
  // Addresses
  { methods: ["GET", "POST"], pattern: /^\/api\/account\/addresses$/, requiresAuth: true },
  {
    methods: ["PATCH", "DELETE"],
    pattern: new RegExp(`^/api/account/addresses/${UUID_PATTERN}$`),
    requiresAuth: true,
  },
  {
    methods: ["PATCH"],
    pattern: new RegExp(`^/api/account/addresses/${UUID_PATTERN}/default$`),
    requiresAuth: true,
  },
  // Wishlist
  { methods: ["GET"], pattern: /^\/api\/wishlist$/, requiresAuth: true },
  {
    methods: ["PUT", "DELETE"],
    pattern: new RegExp(`^/api/wishlist/${UUID_PATTERN}$`),
    requiresAuth: true,
  },
  { methods: ["POST"], pattern: /^\/api\/wishlist\/merge$/, requiresAuth: true },
  // Notifications
  { methods: ["GET"], pattern: /^\/api\/notifications$/, requiresAuth: true },
  { methods: ["GET"], pattern: /^\/api\/notifications\/unread-count$/, requiresAuth: true },
  {
    methods: ["PATCH"],
    pattern: new RegExp(`^/api/notifications/${UUID_PATTERN}/read$`),
    requiresAuth: true,
  },
  { methods: ["PATCH"], pattern: /^\/api\/notifications\/read-all$/, requiresAuth: true },
  // Cart, Coupons, Orders & Reorder
  { methods: ["POST"], pattern: /^\/api\/cart\/validate$/, requiresAuth: false },
  { methods: ["POST"], pattern: /^\/api\/coupons\/validate$/, requiresAuth: false },
  { methods: ["POST"], pattern: /^\/api\/orders$/, requiresAuth: false },
  {
    methods: ["POST"],
    pattern: new RegExp(`^/api/orders/${ORDER_CODE_PATTERN}/reorder-preview$`),
    requiresAuth: false,
  },
  {
    methods: ["POST"],
    pattern: new RegExp(`^/api/orders/${ORDER_CODE_PATTERN}/cancel$`),
    requiresAuth: false,
  },
  {
    methods: ["POST"],
    pattern: new RegExp(`^/api/orders/${ORDER_CODE_PATTERN}/payments/retry$`),
    requiresAuth: false,
  },
  // Reviews
  {
    methods: ["POST", "PATCH", "DELETE"],
    pattern: new RegExp(`^/api/products/${SLUG_PATTERN}/reviews$`),
    requiresAuth: true,
  },
  // Hybrid Chat
  { methods: ["GET"], pattern: /^\/api\/chat\/conversations$/, requiresAuth: true },
  { methods: ["POST"], pattern: /^\/api\/chat\/conversations$/, requiresAuth: false },
  {
    methods: ["GET", "POST"],
    pattern: new RegExp(`^/api/chat/conversations/${UUID_PATTERN}/messages$`),
    requiresAuth: false,
  },
  {
    methods: ["PATCH"],
    pattern: new RegExp(`^/api/chat/conversations/${UUID_PATTERN}/read$`),
    requiresAuth: false,
  },
  {
    methods: ["POST"],
    pattern: new RegExp(`^/api/chat/conversations/${UUID_PATTERN}/close$`),
    requiresAuth: false,
  },
  {
    methods: ["POST"],
    pattern: new RegExp(`^/api/chat/conversations/${UUID_PATTERN}/claim$`),
    requiresAuth: true,
  },
  // Admin (BE still enforces requireAuth + requireAdmin)
  {
    methods: ["GET", "POST", "PATCH", "DELETE"],
    pattern: /^\/api\/admin\/.*$/,
    requiresAuth: true,
  },
];

export type ProxyAllowlistResult =
  | { allowed: true; requiresAuth: boolean }
  | { allowed: false; status: 403; code: "PROXY_ROUTE_FORBIDDEN"; message: string };

export function matchProxyAllowlist(
  method: string,
  apiPath: string
): ProxyAllowlistResult {
  const upperMethod = method.toUpperCase();
  for (const rule of PROXY_ALLOWLIST) {
    if (rule.methods.includes(upperMethod) && rule.pattern.test(apiPath)) {
      return { allowed: true, requiresAuth: rule.requiresAuth };
    }
  }
  return {
    allowed: false,
    status: 403,
    code: "PROXY_ROUTE_FORBIDDEN",
    message: "Đường dẫn hoặc phương thức không được phép truy cập qua BFF Proxy.",
  };
}

const SAFE_FORWARD_HEADERS: readonly [string, string][] = [
  ["content-type", "Content-Type"],
  ["idempotency-key", "Idempotency-Key"],
  ["x-order-token", "X-Order-Token"],
  ["x-chat-token", "X-Chat-Token"],
];

export function buildProxyHeaders(
  incomingHeaders: Headers,
  sessionToken?: string | null
): Record<string, string> {
  const out: Record<string, string> = {};

  for (const [lowerName, canonicalName] of SAFE_FORWARD_HEADERS) {
    const val = incomingHeaders.get(lowerName)?.trim();
    if (val) {
      out[canonicalName] = val;
    }
  }

  const cleanToken = sessionToken?.trim();
  if (cleanToken) {
    out["Authorization"] = `Bearer ${cleanToken}`;
  }

  return out;
}
