export type UserRole = "CUSTOMER" | "ADMIN";

export interface User {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: UserRole;
  isActive?: boolean;
  createdAt?: string;
}

export interface CategoryRef {
  id: string;
  name: string;
  slug: string;
}

export interface CategoryItem extends CategoryRef {
  description: string | null;
  imageUrl: string | null;
  sortOrder: number;
  activeProductCount: number;
}

export interface ProductSummary {
  id: string;
  name: string;
  slug: string;
  sku: string;
  brand: string;
  shortDescription: string;
  thumbnailUrl: string;
  price: number;
  compareAtPrice: number | null;
  hasVariants: boolean;
  totalStock: number;
  isFeatured: boolean;
  isNew: boolean;
  avgRating?: number;
  reviewCount?: number;
  category: CategoryRef;
}

export interface ProductListResponse {
  items: ProductSummary[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface ProductImage {
  id: string;
  imageUrl: string;
  altText: string;
  sortOrder: number;
}

export interface ProductVariant {
  id: string;
  name: string;
  sku: string;
  colorHex: string | null;
  imageUrl: string | null;
  priceOverride: number | null;
  effectivePrice: number;
  stockQuantity: number;
}

export interface ProductDetail extends ProductSummary {
  description: string;
  ingredients: string | null;
  benefits: string | null;
  volume: string | null;
  packaging: string | null;
  usageGuide: string | null;
  storageGuide: string | null;
  origin: string | null;
  stockQuantity: number | null;
}

export interface ProductDetailResponse {
  product: ProductDetail;
  images: ProductImage[];
  variants: ProductVariant[];
  reviewSummary?: ProductReviewSummary;
  recommendedTogether?: RecommendedProductItem[];
  relatedProducts: ProductSummary[];
}

export type CartLineStatus =
  | "OK"
  | "PRICE_CHANGED"
  | "INSUFFICIENT_STOCK"
  | "OUT_OF_STOCK"
  | "INACTIVE"
  | "INVALID_VARIANT";

export interface CartValidateRequestItem {
  productId: string;
  variantId: string | null;
  quantity: number;
  expectedUnitPrice: number;
}

export interface CartValidatedItem {
  productId: string;
  variantId: string | null;
  productName: string;
  variantName: string | null;
  sku: string;
  thumbnailUrl: string;
  quantity: number;
  availableStock: number;
  unitPrice: number;
  lineTotal: number;
  isActive: boolean;
  status: CartLineStatus;
}

export interface PricingSummary {
  subtotal: number;
  productDiscountAmount?: number;
  baseShippingFee?: number;
  shippingDiscountAmount?: number;
  discountAmount: number;
  shippingFee: number;
  freeShipThreshold: number;
  totalAmount: number;
}

export type DiscountType = "PERCENT" | "FIXED" | "SHIPPING";

export interface CartValidateResponse {
  valid: boolean;
  hasChanges: boolean;
  items: CartValidatedItem[];
  pricing: PricingSummary;
  coupon?: {
    code: string;
    name?: string;
    discountType?: DiscountType;
    valid: boolean;
    reason: string | null;
  } | null;
  warnings: string[];
}

export type PaymentMethod = "COD" | "BANK_TRANSFER";
export type OrderStatus =
  | "PENDING_PAYMENT"
  | "PLACED"
  | "CONFIRMED"
  | "PROCESSING"
  | "SHIPPING"
  | "COMPLETED"
  | "CANCELLED";
export type PaymentStatus = "UNPAID" | "PENDING" | "PAID" | "FAILED" | "EXPIRED";
export type AttemptStatus = "PENDING" | "SUCCEEDED" | "FAILED" | "EXPIRED" | "CANCELLED";

export interface CreateOrderRequest {
  mode: "cart" | "buy-now";
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  province: string;
  addressDetail: string;
  note?: string;
  paymentMethod: PaymentMethod;
  items: {
    productId: string;
    variantId: string | null;
    quantity: number;
  }[];
  couponCode?: string;
  saveAddress?: boolean;
  addressLabel?: string;
  agreedSubtotal: number;
  agreedTotal: number;
}

export interface PaymentAttemptInfo {
  id: string;
  paymentCode: string;
  attemptNumber: number;
  method?: PaymentMethod;
  status: AttemptStatus;
  amount: number;
  isSandbox: boolean;
  expiresAt: string;
  failureReason?: string | null;
  transactionId?: string | null;
  verifiedAt?: string | null;
}

export interface OrderHeaderInfo {
  id?: string;
  userId?: string | null;
  orderCode: string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string | null;
  province?: string;
  addressDetail?: string;
  note?: string | null;
  paymentMethod: PaymentMethod;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  subtotal: number;
  productDiscountAmount?: number;
  shippingDiscountAmount?: number;
  couponCodeSnapshot?: string | null;
  discountAmount: number;
  shippingFee: number;
  totalAmount: number;
  createdAt: string;
}

export interface CreateOrderResponse {
  order: OrderHeaderInfo;
  paymentAttempt: PaymentAttemptInfo | null;
  orderAccessToken: string;
  tokenExpiresAt: string;
}

export interface OrderItemSnapshot {
  id: string;
  productId: string;
  variantId: string | null;
  productNameSnapshot: string;
  variantNameSnapshot: string | null;
  skuSnapshot: string;
  thumbnailUrlSnapshot: string;
  unitPriceSnapshot: number;
  quantity: number;
  lineTotal: number;
}

export interface OrderStatusHistoryItem {
  id: string;
  previousStatus: OrderStatus | null;
  newStatus: OrderStatus;
  actorType: "CUSTOMER" | "ADMIN" | "SYSTEM" | "PAYMENT_VERIFIER";
  eventKey: string;
  note: string | null;
  createdAt: string;
}

export interface OrderDetailResponse {
  order: Required<
    Pick<
      OrderHeaderInfo,
      | "orderCode"
      | "customerName"
      | "customerPhone"
      | "customerEmail"
      | "province"
      | "addressDetail"
      | "note"
      | "paymentMethod"
      | "orderStatus"
      | "paymentStatus"
      | "subtotal"
      | "discountAmount"
      | "shippingFee"
      | "totalAmount"
      | "createdAt"
    >
  > &
    Pick<
      OrderHeaderInfo,
      "userId" | "productDiscountAmount" | "shippingDiscountAmount" | "couponCodeSnapshot"
    >;
  orderItems: OrderItemSnapshot[];
  statusHistory?: OrderStatusHistoryItem[];
  currentPaymentAttempt: PaymentAttemptInfo | null;
  paymentHistory: PaymentAttemptInfo[];
  serverTime: string;
}

export interface TrackOrderSummary {
  orderCode: string;
  customerNameMasked: string;
  phoneMasked: string;
  addressMasked: string;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  totalAmount: number;
  createdAt: string;
  itemCount?: number;
  firstItemName?: string | null;
}

export interface TrackOrderResponse {
  orderSummary: TrackOrderSummary;
  statusHistory?: OrderStatusHistoryItem[];
  orderAccessToken: string | null;
  tokenExpiresAt: string | null;
  requiresPhoneVerification?: boolean;
}

export interface PublicCouponItem {
  id: string;
  code: string;
  name: string;
  description: string | null;
  discountType: DiscountType;
  discountValue: number;
  maxDiscountAmount: number | null;
  minOrderAmount: number;
  remainingCount: number;
  perUserLimit: number;
  memberOnly: boolean;
  firstOrderOnly: boolean;
  startsAt: string;
  expiresAt: string;
  usedByUserCount?: number;
  isExhaustedForUser?: boolean;
  eligibleForUser?: boolean;
}

export interface ValidateCouponResponse {
  valid: boolean;
  coupon: {
    id: string;
    code: string;
    name: string;
    description: string | null;
    discountType: DiscountType;
    discountValue: number;
    maxDiscountAmount: number | null;
    minOrderAmount: number;
    memberOnly: boolean;
    firstOrderOnly: boolean;
    expiresAt: string;
  };
  pricingPreview: PricingSummary;
}

export interface ReorderValidItem {
  productId: string;
  variantId: string | null;
  slug: string;
  productName: string;
  variantName: string | null;
  sku: string;
  thumbnailUrl: string;
  oldUnitPrice: number;
  currentUnitPrice: number;
  priceChanged: boolean;
  requestedQuantity: number;
  adjustedQuantity: number;
  quantityAdjusted: boolean;
  availableStock: number;
}

export interface ReorderUnavailableItem {
  productId: string;
  variantId: string | null;
  productName: string;
  variantName: string | null;
  thumbnailUrl: string;
  requestedQuantity: number;
  reason: "OUT_OF_STOCK" | "INACTIVE" | "VARIANT_INACTIVE";
  reasonMessage: string;
}

export interface ReorderPreviewResponse {
  orderCode: string;
  validItems: ReorderValidItem[];
  unavailableItems: ReorderUnavailableItem[];
  canAddAny: boolean;
  hasPriceChanges: boolean;
  hasStockAdjustments: boolean;
}

export interface TrackOrdersByPhoneResponse {
  items: TrackOrderSummary[];
  total: number;
}

export interface OrderHistoryStatusItem {
  orderCode: string;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  totalAmount: number;
  createdAt: string;
  itemCount: number;
  firstItemName: string | null;
}

export interface BlogPostSummary {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  coverImageUrl: string;
  category: string;
  isFeatured?: boolean;
  publishedAt: string;
  authorName?: string;
}

export interface BlogPostDetail extends BlogPostSummary {
  content: string;
}

export interface BlogListResponse {
  items: BlogPostSummary[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export type AddressLabel = "Nhà riêng" | "Văn phòng" | "Khác";

export interface UserAddress {
  id: string;
  userId?: string;
  label: string;
  recipientName: string;
  recipientPhone: string;
  province: string;
  addressDetail: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UpsertAddressRequest {
  label?: string;
  recipientName: string;
  recipientPhone: string;
  province: string;
  addressDetail: string;
  isDefault?: boolean;
}

export interface AccountOrderSummary {
  id?: string;
  orderCode: string;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  totalAmount: number;
  couponCodeSnapshot?: string | null;
  createdAt: string;
  itemCount?: number;
  firstItemName?: string | null;
  firstItemThumbnail?: string | null;
  orderItems?: OrderItemSnapshot[];
}

export interface AccountOrderListResponse {
  items: AccountOrderSummary[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface WishlistItem {
  id?: string;
  productId: string;
  createdAt?: string;
  product: ProductSummary;
}

export type NotificationType = "ORDER" | "PAYMENT" | "PROMOTION" | "CHAT";

export interface NotificationItem {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  referenceType: string | null;
  referenceId: string | null;
  actionUrl: string | null;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationListResponse {
  items: NotificationItem[];
  unreadCount: number;
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface ProductReviewSummary {
  avgRating: number;
  totalReviews: number;
  distribution?: Record<number, number>;
}

export interface ProductReviewItem {
  id: string;
  userId: string;
  authorName: string;
  rating: number;
  title: string | null;
  comment: string;
  isVerifiedPurchase: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProductReviewListResponse {
  items: ProductReviewItem[];
  summary: ProductReviewSummary;
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface ReviewHighlightItem {
  id: string;
  rating: number;
  title: string | null;
  comment: string;
  isVerifiedPurchase: boolean;
  authorName: string;
  productName: string;
  productSlug: string;
  createdAt: string;
}

export interface RecommendedProductItem extends ProductSummary {
  variants?: ProductVariant[];
}

export interface AdminOverviewResponse {
  range: "7d" | "30d";
  kpis: {
    totalOrders: number;
    pendingOrders: number;
    activeProducts: number;
    activeCustomers: number;
    pendingContacts: number;
    openChats: number;
    confirmedCodRevenue: number;
    sandboxSimulatedRevenue: number;
    sandboxSucceededAttempts: number;
  };
  dailySeries: Array<{
    date: string;
    confirmedRevenue: number;
    sandboxVolume: number;
    orderCount: number;
  }>;
  revenueNote: string;
}

export interface AdminOrderRow {
  id: string;
  orderCode: string;
  userId: string | null;
  customerName: string;
  customerPhone: string;
  paymentMethod: PaymentMethod;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  totalAmount: number;
  couponCodeSnapshot: string | null;
  itemCount: number;
  createdAt: string;
}

export interface AdminProductRow {
  id: string;
  categoryId: string;
  category: CategoryRef;
  name: string;
  slug: string;
  sku: string;
  brand: string;
  shortDescription: string;
  description: string;
  thumbnailUrl: string;
  price: number;
  compareAtPrice: number | null;
  hasVariants: boolean;
  stockQuantity: number | null;
  totalAvailableStock: number;
  heldQuantity: number;
  isFeatured: boolean;
  isNew: boolean;
  isActive: boolean;
  variants: Array<{
    id: string;
    name: string;
    sku: string;
    colorHex: string | null;
    imageUrl: string | null;
    priceOverride: number | null;
    stockQuantity: number;
    heldQuantity: number;
    isActive: boolean;
  }>;
}

export interface AdminCategoryRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  sortOrder: number;
  isActive: boolean;
  productCount: number;
}

export interface AdminCouponRow {
  id: string;
  code: string;
  name: string;
  description: string | null;
  discountType: DiscountType;
  discountValue: number;
  maxDiscountAmount: number | null;
  minOrderAmount: number;
  usageLimit: number;
  usedCount: number;
  perUserLimit: number;
  isPublic: boolean;
  memberOnly: boolean;
  firstOrderOnly: boolean;
  isActive: boolean;
  startsAt: string;
  expiresAt: string;
}

export interface AdminReviewRow {
  id: string;
  rating: number;
  title: string | null;
  comment: string;
  isVerifiedPurchase: boolean;
  isVisible: boolean;
  authorName: string;
  authorEmail: string;
  productName: string;
  productSlug: string;
  createdAt: string;
}

export interface AdminCustomerRow {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: UserRole;
  isActive: boolean;
  orderCount: number;
  createdAt: string;
}

export interface AdminContactRow {
  id: string;
  fullName: string;
  contactInfo: string;
  subject: string;
  message: string;
  status: "NEW" | "READ" | "PROCESSED";
  readAt: string | null;
  processedAt: string | null;
  processedByAdminId: string | null;
  createdAt: string;
}

export interface AdminAuditLogRow {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  changeSummary: Record<string, unknown>;
  adminEmail: string;
  adminName: string;
  createdAt: string;
}

export type ConversationStatus = "WAITING_SUPPORT" | "OPEN" | "RESOLVED" | "CLOSED";
export type ChatSenderType = "CUSTOMER" | "GUEST" | "ADMIN" | "SYSTEM" | "BOT";

export interface ChatFAQItem {
  id: string;
  topicKey: string;
  question: string;
  answer: string;
  suggestedRoute: string | null;
  sortOrder: number;
}

export interface ChatMessageItem {
  id: string;
  conversationId: string;
  senderType: ChatSenderType;
  content: string;
  clientMessageId: string;
  createdAt: string;
  localStatus?: "sending" | "sent" | "failed";
}

export interface ChatConversationSummary {
  id: string;
  conversationCode: string;
  status: ConversationStatus;
  subject: string;
  lastMessageAt: string;
  closedAt?: string | null;
  lastMessagePreview?: string;
  unreadCount?: number;
  customerName?: string;
  customerEmail?: string | null;
  isGuest?: boolean;
  userId?: string | null;
  unreadAdminCount?: number;
}

export interface QuickReplyItem {
  id: string;
  title: string;
  content: string;
  isActive: boolean;
  sortOrder: number;
}

export interface ApiErrorEnvelope {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
}
