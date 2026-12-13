import type {
  ApiErrorEnvelope,
  BlogListResponse,
  BlogPostDetail,
  CartValidateRequestItem,
  CartValidateResponse,
  CategoryItem,
  CreateOrderRequest,
  CreateOrderResponse,
  OrderDetailResponse,
  OrderHeaderInfo,
  OrderHistoryStatusItem,
  PaymentAttemptInfo,
  ProductDetailResponse,
  ProductListResponse,
  TrackOrderResponse,
  TrackOrdersByPhoneResponse,
} from "@/types/api";
import type { SiteConfig } from "@/config/site-config";

export class ApiError extends Error {
  status: number;
  code: string;
  details?: Record<string, unknown>;

  constructor(
    message: string,
    status: number,
    code = "API_ERROR",
    details?: Record<string, unknown>
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function getApiBaseUrl(): string {
  if (typeof window === "undefined") {
    return (
      process.env.BACKEND_API_URL ||
      process.env.NEXT_PUBLIC_API_URL ||
      "http://localhost:4000/api"
    ).replace(/\/+$/, "");
  }
  return (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api").replace(
    /\/+$/,
    ""
  );
}

interface RequestOptions extends RequestInit {
  onSlowRequest?: () => void;
  slowThresholdMs?: number;
  timeoutMs?: number;
  baseUrlOverride?: string;
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const {
    onSlowRequest,
    slowThresholdMs = 3500,
    timeoutMs = 30000,
    baseUrlOverride,
    headers,
    ...rest
  } = options;

  const baseUrl = (baseUrlOverride ?? getApiBaseUrl()).replace(/\/+$/, "");
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${baseUrl}${normalizedPath}`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  let slowTimerId: ReturnType<typeof setTimeout> | undefined;

  if (onSlowRequest) {
    slowTimerId = setTimeout(() => {
      onSlowRequest();
    }, slowThresholdMs);
  }

  try {
    const response = await fetch(url, {
      ...rest,
      signal: options.signal ?? controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...headers,
      },
    });

    const contentType = response.headers.get("content-type") || "";
    const isJson = contentType.includes("application/json");
    const body = isJson ? await response.json().catch(() => null) : null;

    if (!response.ok) {
      const envelope = body as ApiErrorEnvelope | null;
      const code = envelope?.error?.code || `HTTP_${response.status}`;
      const message =
        envelope?.error?.message ||
        (response.status === 429
          ? "Bạn thao tác quá nhanh, vui lòng thử lại sau ít phút."
          : response.status >= 500
            ? "Máy chủ đang gặp sự cố tạm thời. Vui lòng thử lại sau."
            : "Yêu cầu không thành công. Vui lòng kiểm tra lại thông tin.");

      throw new ApiError(message, response.status, code, envelope?.error?.details);
    }

    return body as T;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ApiError(
        "Kết nối đến máy chủ quá thời gian chờ. Máy chủ có thể đang khởi động lại, vui lòng thử lại.",
        504,
        "REQUEST_TIMEOUT"
      );
    }
    throw new ApiError(
      "Không thể kết nối đến máy chủ LEMONADE. Vui lòng kiểm tra mạng hoặc thử lại sau ít giây.",
      0,
      "NETWORK_ERROR"
    );
  } finally {
    clearTimeout(timeoutId);
    if (slowTimerId) {
      clearTimeout(slowTimerId);
    }
  }
}

export async function fetchSiteConfig(): Promise<SiteConfig> {
  return apiRequest<SiteConfig>("/site-config", {
    cache: "no-store",
  });
}

export async function fetchCategories(
  onSlowRequest?: () => void
): Promise<{ items: CategoryItem[] }> {
  return apiRequest<{ items: CategoryItem[] }>("/categories", {
    cache: "no-store",
    onSlowRequest,
  });
}

export interface ProductQueryParams {
  category?: string;
  q?: string;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  featured?: boolean;
  isNew?: boolean;
  sort?: "newest" | "price_asc" | "price_desc" | "featured";
  page?: number;
  pageSize?: number;
}

export async function fetchProducts(
  params: ProductQueryParams = {},
  onSlowRequest?: () => void
): Promise<ProductListResponse> {
  const search = new URLSearchParams();
  if (params.category) search.set("category", params.category);
  if (params.q && params.q.trim()) search.set("q", params.q.trim());
  if (typeof params.minPrice === "number") search.set("minPrice", String(params.minPrice));
  if (typeof params.maxPrice === "number") search.set("maxPrice", String(params.maxPrice));
  if (params.inStock) search.set("inStock", "true");
  if (params.featured) search.set("featured", "true");
  if (params.isNew) search.set("isNew", "true");
  if (params.sort) search.set("sort", params.sort);
  if (params.page) search.set("page", String(params.page));
  if (params.pageSize) search.set("pageSize", String(Math.min(48, params.pageSize)));

  const qs = search.toString();
  return apiRequest<ProductListResponse>(`/products${qs ? `?${qs}` : ""}`, {
    cache: "no-store",
    onSlowRequest,
  });
}

export async function fetchProductBySlug(
  slug: string,
  onSlowRequest?: () => void
): Promise<ProductDetailResponse> {
  return apiRequest<ProductDetailResponse>(`/products/${encodeURIComponent(slug)}`, {
    cache: "no-store",
    onSlowRequest,
  });
}

export async function validateCart(
  items: CartValidateRequestItem[],
  expectedShippingFee: number,
  onSlowRequest?: () => void
): Promise<CartValidateResponse> {
  return apiRequest<CartValidateResponse>("/cart/validate", {
    method: "POST",
    body: JSON.stringify({ items, expectedShippingFee }),
    onSlowRequest,
  });
}

export async function createOrder(
  payload: CreateOrderRequest,
  idempotencyKey: string,
  onSlowRequest?: () => void
): Promise<CreateOrderResponse> {
  return apiRequest<CreateOrderResponse>("/orders", {
    method: "POST",
    headers: {
      "Idempotency-Key": idempotencyKey,
    },
    body: JSON.stringify(payload),
    onSlowRequest,
  });
}

export async function fetchOrderByCode(
  orderCode: string,
  orderToken: string,
  onSlowRequest?: () => void
): Promise<OrderDetailResponse> {
  return apiRequest<OrderDetailResponse>(`/orders/${encodeURIComponent(orderCode)}`, {
    method: "GET",
    cache: "no-store",
    headers: {
      "X-Order-Token": orderToken,
    },
    onSlowRequest,
  });
}

export async function cancelOrder(
  orderCode: string,
  orderToken: string,
  reason?: string
): Promise<{ order: OrderHeaderInfo; releasedReservationsCount: number }> {
  return apiRequest(`/orders/${encodeURIComponent(orderCode)}/cancel`, {
    method: "POST",
    headers: {
      "X-Order-Token": orderToken,
    },
    body: JSON.stringify(reason ? { reason } : {}),
  });
}

export async function retryOrderPayment(
  orderCode: string,
  orderToken: string
): Promise<{ order: OrderHeaderInfo; paymentAttempt: PaymentAttemptInfo }> {
  return apiRequest(`/orders/${encodeURIComponent(orderCode)}/payments/retry`, {
    method: "POST",
    headers: {
      "X-Order-Token": orderToken,
    },
    body: JSON.stringify({}),
  });
}

export async function trackOrder(
  orderCode: string,
  phone?: string,
  onSlowRequest?: () => void
): Promise<TrackOrderResponse> {
  const trimmedPhone = phone?.trim();
  return apiRequest<TrackOrderResponse>("/orders/track", {
    method: "POST",
    body: JSON.stringify(
      trimmedPhone
        ? { orderCode: orderCode.trim(), phone: trimmedPhone }
        : { orderCode: orderCode.trim() }
    ),
    onSlowRequest,
  });
}

export async function trackOrdersByPhone(
  phone: string,
  onSlowRequest?: () => void
): Promise<TrackOrdersByPhoneResponse> {
  return apiRequest<TrackOrdersByPhoneResponse>("/orders/track-by-phone", {
    method: "POST",
    body: JSON.stringify({ phone: phone.trim() }),
    onSlowRequest,
  });
}

export async function fetchOrderHistorySummaries(
  orderCodes: string[]
): Promise<{ items: OrderHistoryStatusItem[] }> {
  return apiRequest<{ items: OrderHistoryStatusItem[] }>("/orders/history-summary", {
    method: "POST",
    body: JSON.stringify({ orderCodes }),
  });
}

export interface SimulateSandboxPayload {
  orderCode: string;
  paymentCode: string;
  transactionId: string;
  amount: number;
  outcome: "SUCCESS" | "FAIL" | "EXPIRE";
  failureReason?: string;
}

export async function simulateSandboxPayment(
  payload: SimulateSandboxPayload
): Promise<{
  sandboxBanner: string;
  order: OrderHeaderInfo;
  paymentAttempt: PaymentAttemptInfo;
}> {
  // Calls Next.js server-side proxy so SIMULATOR_API_KEY stays strictly server-side
  return apiRequest("/api/sandbox/simulate", {
    baseUrlOverride: "",
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function fetchBlogPosts(
  page = 1,
  pageSize = 10,
  featured?: boolean,
  onSlowRequest?: () => void
): Promise<BlogListResponse> {
  const search = new URLSearchParams({
    page: String(page),
    pageSize: String(Math.min(48, pageSize)),
  });
  if (typeof featured === "boolean") {
    search.set("featured", String(featured));
  }
  return apiRequest<BlogListResponse>(`/blog?${search.toString()}`, {
    cache: "no-store",
    onSlowRequest,
  });
}

export async function fetchBlogBySlug(slug: string): Promise<{ post: BlogPostDetail } | BlogPostDetail> {
  return apiRequest(`/blog/${encodeURIComponent(slug)}`, {
    cache: "no-store",
  });
}

export async function submitContact(payload: {
  fullName: string;
  contactInfo: string;
  subject: string;
  message: string;
}): Promise<{ id: string; message: string }> {
  return apiRequest("/contact", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function subscribeNewsletter(email: string): Promise<{
  status: "subscribed" | "already_subscribed";
  message: string;
}> {
  return apiRequest("/newsletter", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}
