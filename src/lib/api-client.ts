import type {
  AccountOrderListResponse,
  AdminAuditLogRow,
  AdminCategoryRow,
  AdminContactRow,
  AdminCouponRow,
  AdminCustomerRow,
  AdminOrderRow,
  AdminOverviewResponse,
  AdminProductRow,
  AdminReviewRow,
  ApiErrorEnvelope,
  BlogListResponse,
  BlogPostDetail,
  CartValidateRequestItem,
  CartValidateResponse,
  CategoryItem,
  ChatConversationSummary,
  ChatFAQItem,
  ChatMessageItem,
  ConversationStatus,
  CreateOrderRequest,
  CreateOrderResponse,
  NotificationListResponse,
  OrderDetailResponse,
  OrderHeaderInfo,
  OrderHistoryStatusItem,
  PaymentAttemptInfo,
  ProductDetailResponse,
  ProductListResponse,
  ProductReviewItem,
  ProductReviewListResponse,
  ProductReviewSummary,
  ProductSummary,
  PublicCouponItem,
  QuickReplyItem,
  RecommendedProductItem,
  ReorderPreviewResponse,
  ReviewHighlightItem,
  TrackOrderResponse,
  TrackOrdersByPhoneResponse,
  UpsertAddressRequest,
  User,
  UserAddress,
  ValidateCouponResponse,
  WishlistItem,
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

export async function bffRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  return apiRequest<T>(path, {
    ...options,
    baseUrlOverride: "",
    credentials: "include",
    cache: "no-store",
  });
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
  onSlowRequest?: () => void,
  couponCode?: string,
  expectedTotalAmount?: number
): Promise<CartValidateResponse> {
  return bffRequest<CartValidateResponse>("/api/proxy/cart/validate", {
    method: "POST",
    body: JSON.stringify({
      items,
      expectedShippingFee,
      ...(couponCode ? { couponCode } : {}),
      ...(expectedTotalAmount !== undefined ? { expectedTotalAmount } : {}),
    }),
    onSlowRequest,
  });
}

export async function fetchPublicCoupons(
  onSlowRequest?: () => void
): Promise<{ items: PublicCouponItem[]; serverTime: string }> {
  return apiRequest<{ items: PublicCouponItem[]; serverTime: string }>("/coupons/public", {
    cache: "no-store",
    onSlowRequest,
  });
}

export async function validateCouponCode(
  code: string,
  subtotal: number
): Promise<ValidateCouponResponse> {
  return bffRequest<ValidateCouponResponse>("/api/proxy/coupons/validate", {
    method: "POST",
    body: JSON.stringify({ code, subtotal }),
  });
}

export async function previewOrderReorder(
  orderCode: string,
  orderToken?: string | null
): Promise<ReorderPreviewResponse> {
  const headers: Record<string, string> = {};
  if (orderToken && orderToken.trim()) {
    headers["X-Order-Token"] = orderToken.trim();
  }
  return bffRequest<ReorderPreviewResponse>(
    `/api/proxy/orders/${encodeURIComponent(orderCode)}/reorder-preview`,
    {
      method: "POST",
      headers,
      body: JSON.stringify({}),
    }
  );
}

export async function createOrder(
  payload: CreateOrderRequest,
  idempotencyKey: string,
  onSlowRequest?: () => void
): Promise<CreateOrderResponse> {
  return bffRequest<CreateOrderResponse>("/api/proxy/orders", {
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
  payload: SimulateSandboxPayload,
  orderToken?: string | null
): Promise<{
  sandboxBanner: string;
  order: OrderHeaderInfo;
  paymentAttempt: PaymentAttemptInfo;
}> {
  // Calls Next.js server-side proxy so SIMULATOR_API_KEY stays strictly server-side
  const headers: Record<string, string> = {};
  if (orderToken && orderToken.trim()) {
    headers["X-Order-Token"] = orderToken.trim();
  }
  return bffRequest("/api/sandbox/simulate", {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  });
}

export async function fetchAuthMe(): Promise<{ user: User | null }> {
  return bffRequest<{ user: User | null }>("/api/auth/me", {
    method: "GET",
  });
}

export async function loginAuth(payload: {
  email: string;
  password: string;
}): Promise<{ user: User }> {
  return bffRequest<{ user: User }>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function registerAuth(payload: {
  email: string;
  password: string;
  confirmPassword: string;
  fullName: string;
  phone?: string;
}): Promise<{ user: User }> {
  return bffRequest<{ user: User }>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function logoutAuth(allDevices = false): Promise<{ success: boolean }> {
  return bffRequest<{ success: boolean }>("/api/auth/logout", {
    method: "POST",
    body: JSON.stringify({ allDevices }),
  });
}

export async function changePasswordAuth(payload: {
  currentPassword: string;
  newPassword: string;
  confirmNewPassword: string;
}): Promise<{ message: string; requiresReLogin?: boolean }> {
  return bffRequest<{ message: string; requiresReLogin?: boolean }>(
    "/api/auth/change-password",
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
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

// Account Profile, Orders, Address Book & Wishlist (via BFF Proxy)

export async function fetchAccountProfile(): Promise<{ user: User }> {
  return bffRequest<{ user: User }>("/api/proxy/account/profile", {
    method: "GET",
  });
}

export async function updateAccountProfile(payload: {
  fullName: string;
  phone: string | null;
}): Promise<{ user: User }> {
  return bffRequest<{ user: User }>("/api/proxy/account/profile", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function fetchAccountOrders(
  params: { page?: number; pageSize?: number; status?: string } = {},
  onSlowRequest?: () => void
): Promise<AccountOrderListResponse> {
  const search = new URLSearchParams();
  if (params.page) search.set("page", String(params.page));
  if (params.pageSize) search.set("pageSize", String(Math.min(48, params.pageSize)));
  if (params.status) search.set("status", params.status);
  const qs = search.toString();
  return bffRequest<AccountOrderListResponse>(
    `/api/proxy/account/orders${qs ? `?${qs}` : ""}`,
    {
      method: "GET",
      onSlowRequest,
    }
  );
}

export async function fetchAccountOrderDetail(
  orderCode: string,
  onSlowRequest?: () => void
): Promise<OrderDetailResponse> {
  return bffRequest<OrderDetailResponse>(
    `/api/proxy/account/orders/${encodeURIComponent(orderCode)}`,
    {
      method: "GET",
      onSlowRequest,
    }
  );
}

export async function cancelAccountOrder(
  orderCode: string,
  reason?: string
): Promise<{ order: OrderHeaderInfo; releasedReservationsCount?: number }> {
  return bffRequest<{ order: OrderHeaderInfo; releasedReservationsCount?: number }>(
    `/api/proxy/orders/${encodeURIComponent(orderCode)}/cancel`,
    {
      method: "POST",
      body: JSON.stringify(reason ? { reason } : {}),
    }
  );
}

export async function fetchAccountAddresses(
  onSlowRequest?: () => void
): Promise<{ items: UserAddress[]; maxAddresses?: number }> {
  return bffRequest<{ items: UserAddress[]; maxAddresses?: number }>(
    "/api/proxy/account/addresses",
    {
      method: "GET",
      onSlowRequest,
    }
  );
}

export async function createAccountAddress(
  payload: UpsertAddressRequest
): Promise<{ address: UserAddress }> {
  return bffRequest<{ address: UserAddress }>("/api/proxy/account/addresses", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateAccountAddress(
  id: string,
  payload: Partial<UpsertAddressRequest>
): Promise<{ address: UserAddress }> {
  return bffRequest<{ address: UserAddress }>(
    `/api/proxy/account/addresses/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    }
  );
}

export async function setDefaultAccountAddress(
  id: string
): Promise<{ address: UserAddress }> {
  return bffRequest<{ address: UserAddress }>(
    `/api/proxy/account/addresses/${encodeURIComponent(id)}/default`,
    {
      method: "PATCH",
      body: JSON.stringify({}),
    }
  );
}

export async function deleteAccountAddress(
  id: string
): Promise<{ success?: boolean }> {
  return bffRequest<{ success?: boolean }>(
    `/api/proxy/account/addresses/${encodeURIComponent(id)}`,
    {
      method: "DELETE",
    }
  );
}

function normalizeWishlistProducts(
  rawItems: Array<ProductSummary | WishlistItem> | undefined
): ProductSummary[] {
  if (!Array.isArray(rawItems)) return [];
  const out: ProductSummary[] = [];
  const seen = new Set<string>();
  for (const entry of rawItems) {
    const product =
      entry && typeof entry === "object" && "product" in entry && entry.product
        ? entry.product
        : (entry as ProductSummary);
    if (product && typeof product.id === "string" && !seen.has(product.id)) {
      seen.add(product.id);
      out.push(product);
    }
  }
  return out;
}

export async function fetchWishlist(): Promise<{ items: ProductSummary[] }> {
  const res = await bffRequest<{ items?: Array<ProductSummary | WishlistItem> }>(
    "/api/proxy/wishlist",
    {
      method: "GET",
    }
  );
  return {
    items: normalizeWishlistProducts(res?.items),
  };
}

export async function addWishlistItem(productId: string): Promise<{ added?: boolean }> {
  return bffRequest<{ added?: boolean }>(
    `/api/proxy/wishlist/${encodeURIComponent(productId)}`,
    {
      method: "PUT",
      body: JSON.stringify({}),
    }
  );
}

export async function removeWishlistItem(productId: string): Promise<{ removed?: boolean }> {
  return bffRequest<{ removed?: boolean }>(
    `/api/proxy/wishlist/${encodeURIComponent(productId)}`,
    {
      method: "DELETE",
    }
  );
}

export async function mergeWishlist(
  productIds: string[]
): Promise<{ items?: ProductSummary[]; mergedCount?: number }> {
  const res = await bffRequest<{
    items?: Array<ProductSummary | WishlistItem>;
    mergedCount?: number;
  }>("/api/proxy/wishlist/merge", {
    method: "POST",
    body: JSON.stringify({ productIds }),
  });
  return {
    items: res?.items ? normalizeWishlistProducts(res.items) : undefined,
    mergedCount: res?.mergedCount,
  };
}

// --- NOTIFICATIONS (Phase 9) ---

export async function fetchNotifications(
  params: { unreadOnly?: boolean; page?: number; pageSize?: number } = {}
): Promise<NotificationListResponse> {
  const qs = new URLSearchParams();
  if (params.unreadOnly) qs.set("unreadOnly", "true");
  if (params.page) qs.set("page", String(params.page));
  if (params.pageSize) qs.set("pageSize", String(params.pageSize));
  return bffRequest<NotificationListResponse>(
    `/api/proxy/notifications${qs.toString() ? `?${qs.toString()}` : ""}`,
    { method: "GET" }
  );
}

export async function fetchUnreadNotificationCount(): Promise<{ unreadCount: number }> {
  return bffRequest<{ unreadCount: number }>("/api/proxy/notifications/unread-count", {
    method: "GET",
  });
}

export async function markNotificationRead(
  id: string
): Promise<{ unreadCount: number }> {
  return bffRequest<{ unreadCount: number }>(
    `/api/proxy/notifications/${encodeURIComponent(id)}/read`,
    { method: "PATCH", body: JSON.stringify({}) }
  );
}

export async function markAllNotificationsRead(): Promise<{
  updatedCount: number;
  unreadCount: number;
}> {
  return bffRequest<{ updatedCount: number; unreadCount: number }>(
    "/api/proxy/notifications/read-all",
    { method: "PATCH", body: JSON.stringify({}) }
  );
}

// --- REVIEWS & RECOMMENDATIONS (Phase 10) ---

export async function fetchReviewHighlights(): Promise<{ items: ReviewHighlightItem[] }> {
  return apiRequest<{ items: ReviewHighlightItem[] }>("/reviews/highlights", {
    cache: "no-store",
  });
}

export async function fetchProductReviews(
  slug: string,
  params: { rating?: number; verifiedOnly?: boolean; page?: number; pageSize?: number } = {}
): Promise<ProductReviewListResponse> {
  const qs = new URLSearchParams();
  if (params.rating) qs.set("rating", String(params.rating));
  if (params.verifiedOnly) qs.set("verifiedOnly", "true");
  if (params.page) qs.set("page", String(params.page));
  if (params.pageSize) qs.set("pageSize", String(params.pageSize));
  return apiRequest<ProductReviewListResponse>(
    `/products/${encodeURIComponent(slug)}/reviews${qs.toString() ? `?${qs.toString()}` : ""}`,
    { cache: "no-store" }
  );
}

export async function submitProductReview(
  slug: string,
  payload: { rating: number; title?: string; comment: string }
): Promise<{ review: ProductReviewItem; summary: ProductReviewSummary }> {
  return bffRequest(`/api/proxy/products/${encodeURIComponent(slug)}/reviews`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateProductReview(
  slug: string,
  payload: { rating?: number; title?: string; comment?: string }
): Promise<{ review: ProductReviewItem; summary: ProductReviewSummary }> {
  return bffRequest(`/api/proxy/products/${encodeURIComponent(slug)}/reviews`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deleteProductReview(
  slug: string
): Promise<{ deleted: boolean; summary: ProductReviewSummary }> {
  return bffRequest(`/api/proxy/products/${encodeURIComponent(slug)}/reviews`, {
    method: "DELETE",
  });
}

export async function fetchCartRecommendations(
  productIds: string[]
): Promise<{ items: RecommendedProductItem[] }> {
  return apiRequest<{ items: RecommendedProductItem[] }>("/recommendations/cart", {
    method: "POST",
    body: JSON.stringify({ productIds }),
  });
}

// --- ADMIN DASHBOARD API (Phase 11, BFF -> /api/admin/*) ---

export async function fetchAdminOverview(range: "7d" | "30d" = "7d"): Promise<AdminOverviewResponse> {
  return bffRequest<AdminOverviewResponse>(`/api/proxy/admin/overview?range=${range}`, {
    method: "GET",
  });
}

export async function fetchAdminOrders(params: { status?: string; q?: string; page?: number } = {}): Promise<{
  items: AdminOrderRow[];
  total: number;
  page: number;
  totalPages: number;
}> {
  const qs = new URLSearchParams();
  if (params.status) qs.set("status", params.status);
  if (params.q) qs.set("q", params.q);
  if (params.page) qs.set("page", String(params.page));
  return bffRequest(`/api/proxy/admin/orders${qs.toString() ? `?${qs.toString()}` : ""}`, {
    method: "GET",
  });
}

export async function fetchAdminOrderDetail(orderCode: string): Promise<OrderDetailResponse & {
  paymentAttempts?: PaymentAttemptInfo[];
}> {
  return bffRequest(`/api/proxy/admin/orders/${encodeURIComponent(orderCode)}`, {
    method: "GET",
  });
}

export async function advanceAdminOrder(
  orderCode: string,
  targetStatus: "CONFIRMED" | "PROCESSING" | "SHIPPING" | "COMPLETED",
  codCollected?: boolean
): Promise<{ order: AdminOrderRow }> {
  return bffRequest(`/api/proxy/admin/orders/${encodeURIComponent(orderCode)}/advance`, {
    method: "POST",
    body: JSON.stringify({ targetStatus, codCollected }),
  });
}

export async function cancelAdminOrder(orderCode: string, reason: string) {
  return bffRequest(`/api/proxy/admin/orders/${encodeURIComponent(orderCode)}/cancel`, {
    method: "POST",
    body: JSON.stringify({ reason }),
  });
}

export async function fetchAdminProducts(): Promise<{ items: AdminProductRow[] }> {
  return bffRequest("/api/proxy/admin/products", { method: "GET" });
}

export async function createAdminProduct(payload: Record<string, unknown>) {
  return bffRequest("/api/proxy/admin/products", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateAdminProduct(id: string, payload: Record<string, unknown>) {
  return bffRequest(`/api/proxy/admin/products/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deleteAdminProduct(id: string) {
  return bffRequest(`/api/proxy/admin/products/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export async function updateAdminVariant(id: string, payload: Record<string, unknown>) {
  return bffRequest(`/api/proxy/admin/variants/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function fetchAdminCategories(): Promise<{ items: AdminCategoryRow[] }> {
  return bffRequest("/api/proxy/admin/categories", { method: "GET" });
}

export async function createAdminCategory(payload: Record<string, unknown>) {
  return bffRequest("/api/proxy/admin/categories", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateAdminCategory(id: string, payload: Record<string, unknown>) {
  return bffRequest(`/api/proxy/admin/categories/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function fetchAdminCoupons(): Promise<{ items: AdminCouponRow[] }> {
  return bffRequest("/api/proxy/admin/coupons", { method: "GET" });
}

export async function createAdminCoupon(payload: Record<string, unknown>) {
  return bffRequest("/api/proxy/admin/coupons", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateAdminCoupon(id: string, payload: Record<string, unknown>) {
  return bffRequest(`/api/proxy/admin/coupons/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function fetchAdminReviews(): Promise<{ items: AdminReviewRow[] }> {
  return bffRequest("/api/proxy/admin/reviews", { method: "GET" });
}

export async function toggleAdminReviewVisibility(id: string, isVisible: boolean) {
  return bffRequest(`/api/proxy/admin/reviews/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify({ isVisible }),
  });
}

export async function fetchAdminCustomers(): Promise<{ items: AdminCustomerRow[] }> {
  return bffRequest("/api/proxy/admin/customers", { method: "GET" });
}

export async function toggleAdminCustomerActive(id: string, isActive: boolean) {
  return bffRequest(`/api/proxy/admin/customers/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify({ isActive }),
  });
}

export async function fetchAdminContacts(): Promise<{ items: AdminContactRow[] }> {
  return bffRequest("/api/proxy/admin/contacts", { method: "GET" });
}

export async function updateAdminContactStatus(id: string, status: "READ" | "PROCESSED") {
  return bffRequest(`/api/proxy/admin/contacts/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

export async function fetchAdminAuditLogs(): Promise<{ items: AdminAuditLogRow[] }> {
  return bffRequest("/api/proxy/admin/audit-logs", { method: "GET" });
}

// --- HYBRID CHAT (Phase 12: LEMONADE. Care) ---

export async function fetchChatFaqs(): Promise<{ items: ChatFAQItem[] }> {
  return apiRequest<{ items: ChatFAQItem[] }>("/chat/faqs", { cache: "no-store" });
}

export async function createChatConversation(payload: {
  subject: string;
  initialMessage: string;
  clientMessageId: string;
  guestDisplayName?: string;
}): Promise<{
  conversation: ChatConversationSummary;
  initialMessage: ChatMessageItem;
  guestChatToken?: string;
}> {
  return bffRequest("/api/proxy/chat/conversations", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function fetchCustomerConversations(): Promise<{
  items: ChatConversationSummary[];
}> {
  return bffRequest("/api/proxy/chat/conversations", { method: "GET" });
}

export async function fetchChatMessages(
  conversationId: string,
  options: { afterCursor?: string | null; limit?: number; chatToken?: string | null } = {}
): Promise<{
  conversation: ChatConversationSummary;
  messages: ChatMessageItem[];
  nextCursor: string | null;
  unreadCount: number;
}> {
  const qs = new URLSearchParams();
  if (options.afterCursor) qs.set("afterCursor", options.afterCursor);
  if (options.limit) qs.set("limit", String(options.limit));
  const headers: Record<string, string> = {};
  if (options.chatToken) headers["X-Chat-Token"] = options.chatToken;
  return bffRequest(
    `/api/proxy/chat/conversations/${encodeURIComponent(conversationId)}/messages${qs.toString() ? `?${qs.toString()}` : ""}`,
    { method: "GET", headers }
  );
}

export async function sendChatMessage(
  conversationId: string,
  payload: { content: string; clientMessageId: string },
  chatToken?: string | null
): Promise<{ message: ChatMessageItem; conversation: ChatConversationSummary }> {
  const headers: Record<string, string> = {};
  if (chatToken) headers["X-Chat-Token"] = chatToken;
  return bffRequest(
    `/api/proxy/chat/conversations/${encodeURIComponent(conversationId)}/messages`,
    {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    }
  );
}

export async function markChatRead(
  conversationId: string,
  lastReadMessageId?: string,
  chatToken?: string | null
): Promise<{ unreadCount: number }> {
  const headers: Record<string, string> = {};
  if (chatToken) headers["X-Chat-Token"] = chatToken;
  return bffRequest(
    `/api/proxy/chat/conversations/${encodeURIComponent(conversationId)}/read`,
    {
      method: "PATCH",
      headers,
      body: JSON.stringify(lastReadMessageId ? { lastReadMessageId } : {}),
    }
  );
}

export async function closeChatConversation(
  conversationId: string,
  chatToken?: string | null
): Promise<{ conversation: ChatConversationSummary }> {
  const headers: Record<string, string> = {};
  if (chatToken) headers["X-Chat-Token"] = chatToken;
  return bffRequest(
    `/api/proxy/chat/conversations/${encodeURIComponent(conversationId)}/close`,
    {
      method: "POST",
      headers,
      body: JSON.stringify({}),
    }
  );
}

export async function fetchAdminChatConversations(params: {
  status?: ConversationStatus | "";
  q?: string;
  unreadOnly?: boolean;
} = {}): Promise<{ items: ChatConversationSummary[]; total: number }> {
  const qs = new URLSearchParams();
  if (params.status) qs.set("status", params.status);
  if (params.q) qs.set("q", params.q);
  if (params.unreadOnly) qs.set("unreadOnly", "true");
  return bffRequest(
    `/api/proxy/admin/chat/conversations${qs.toString() ? `?${qs.toString()}` : ""}`,
    { method: "GET" }
  );
}

export async function fetchAdminChatMessages(
  conversationId: string,
  afterCursor?: string | null
): Promise<{
  conversation: ChatConversationSummary;
  customerOrders: Array<{
    orderCode: string;
    orderStatus: string;
    paymentStatus: string;
    totalAmount: number;
    createdAt: string;
  }>;
  messages: ChatMessageItem[];
  nextCursor: string | null;
}> {
  const qs = afterCursor ? `?afterCursor=${encodeURIComponent(afterCursor)}` : "";
  return bffRequest(
    `/api/proxy/admin/chat/conversations/${encodeURIComponent(conversationId)}/messages${qs}`,
    { method: "GET" }
  );
}

export async function replyAdminChat(
  conversationId: string,
  payload: { content: string; clientMessageId: string }
): Promise<{ message: ChatMessageItem; conversation: ChatConversationSummary }> {
  return bffRequest(
    `/api/proxy/admin/chat/conversations/${encodeURIComponent(conversationId)}/reply`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}

export async function updateAdminChatStatus(
  conversationId: string,
  status: "OPEN" | "RESOLVED" | "CLOSED"
): Promise<{ conversation: ChatConversationSummary }> {
  return bffRequest(
    `/api/proxy/admin/chat/conversations/${encodeURIComponent(conversationId)}/status`,
    {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }
  );
}

export async function markAdminChatRead(conversationId: string): Promise<void> {
  await bffRequest(
    `/api/proxy/admin/chat/conversations/${encodeURIComponent(conversationId)}/read`,
    { method: "PATCH", body: JSON.stringify({}) }
  );
}

export async function fetchAdminQuickReplies(): Promise<{ items: QuickReplyItem[] }> {
  return bffRequest("/api/proxy/admin/chat/quick-replies", { method: "GET" });
}

export async function createAdminQuickReply(payload: {
  title: string;
  content: string;
}): Promise<{ item: QuickReplyItem }> {
  return bffRequest("/api/proxy/admin/chat/quick-replies", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function deleteAdminQuickReply(id: string): Promise<void> {
  await bffRequest(`/api/proxy/admin/chat/quick-replies/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
