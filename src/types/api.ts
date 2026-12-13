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
  discountAmount: number;
  shippingFee: number;
  freeShipThreshold: number;
  totalAmount: number;
}

export interface CartValidateResponse {
  valid: boolean;
  hasChanges: boolean;
  items: CartValidatedItem[];
  pricing: PricingSummary;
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
  >;
  orderItems: OrderItemSnapshot[];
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
  orderAccessToken: string | null;
  tokenExpiresAt: string | null;
  requiresPhoneVerification?: boolean;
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

export interface ApiErrorEnvelope {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
}
