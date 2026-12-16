"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Heart, Minus, Plus, ShoppingBag, Zap } from "lucide-react";
import type { ProductDetailResponse, ProductVariant } from "@/types/api";
import { formatVnd } from "@/lib/formatters";
import { useCart } from "@/store/cart-store";
import { useWishlist } from "@/store/wishlist-context";
import { MAX_LINE_QUANTITY, setBuyNowItem } from "@/store/buy-now-store";
import { recordRecentlyViewed } from "@/lib/recently-viewed";
import { EditorialImage } from "@/components/ui/EditorialImage";
import { ProductCard } from "@/components/products/ProductCard";
import { ProductReviewsSection } from "@/components/products/ProductReviewsSection";
import { RecentlyViewedStrip } from "@/components/products/RecentlyViewedStrip";
import { RecommendedTogetherSection } from "@/components/products/RecommendedTogetherSection";

type DetailTab = "description" | "ingredients" | "usage";

export function ProductDetailClient({ data }: { data: ProductDetailResponse }) {
  const router = useRouter();
  const { addItem, isDrawerOpen } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { product, images, variants, relatedProducts } = data;
  const wishlisted = isWishlisted(product.id);

  const galleryImages = useMemo(() => {
    const list: Array<{ url: string; alt: string }> = [];
    const seen = new Set<string>();
    if (product.thumbnailUrl) {
      seen.add(product.thumbnailUrl);
      list.push({ url: product.thumbnailUrl, alt: product.name });
    }
    for (const img of images) {
      if (img.imageUrl && !seen.has(img.imageUrl)) {
        seen.add(img.imageUrl);
        list.push({ url: img.imageUrl, alt: img.altText || product.name });
      }
    }
    for (const v of variants) {
      if (v.imageUrl && !seen.has(v.imageUrl)) {
        seen.add(v.imageUrl);
        list.push({ url: v.imageUrl, alt: `${product.name} - ${v.name}` });
      }
    }
    return list;
  }, [product, images, variants]);

  const [activeImageUrl, setActiveImageUrl] = useState<string>(
    galleryImages[0]?.url || product.thumbnailUrl
  );
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    product.hasVariants && variants.length === 1 ? variants[0].id : null
  );
  const [quantity, setQuantity] = useState<number>(1);
  const [variantWarning, setVariantWarning] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<DetailTab>("description");
  const [showStickyBar, setShowStickyBar] = useState(false);

  const primaryCtaRef = useRef<HTMLDivElement | null>(null);

  const selectedVariant: ProductVariant | null = useMemo(() => {
    if (!product.hasVariants || !selectedVariantId) return null;
    return variants.find((v) => v.id === selectedVariantId) || null;
  }, [product.hasVariants, selectedVariantId, variants]);

  const computedTotalStock = useMemo(() => {
    if (product.hasVariants) {
      return variants.reduce((sum, v) => sum + Math.max(0, v.stockQuantity), 0);
    }
    return Math.max(0, product.stockQuantity ?? product.totalStock ?? 0);
  }, [product, variants]);

  const activeStock = product.hasVariants
    ? selectedVariant
      ? selectedVariant.stockQuantity
      : computedTotalStock
    : computedTotalStock;

  const activePrice = selectedVariant ? selectedVariant.effectivePrice : product.price;
  const activeSku = selectedVariant ? selectedVariant.sku : product.sku;
  const maxSelectableQty = Math.max(1, Math.min(MAX_LINE_QUANTITY, activeStock));
  const isOutOfStock = product.hasVariants
    ? selectedVariant
      ? selectedVariant.stockQuantity <= 0
      : computedTotalStock <= 0
    : activeStock <= 0;

  useEffect(() => {
    recordRecentlyViewed({ id: product.id, slug: product.slug });
  }, [product.id, product.slug]);

  useEffect(() => {
    if (quantity > maxSelectableQty) {
      setQuantity(maxSelectableQty);
    }
  }, [quantity, maxSelectableQty]);

  useEffect(() => {
    const el = primaryCtaRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setShowStickyBar(!entry.isIntersecting);
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const handleSelectVariant = (variant: ProductVariant) => {
    setSelectedVariantId(variant.id);
    setVariantWarning(null);
    if (variant.imageUrl) {
      setActiveImageUrl(variant.imageUrl);
    }
    if (variant.stockQuantity > 0) {
      setQuantity((prev) => Math.min(prev, Math.min(MAX_LINE_QUANTITY, variant.stockQuantity)));
    }
  };

  const ensureValidSelection = (): boolean => {
    if (product.hasVariants && !selectedVariant) {
      setVariantWarning("Vui lòng chọn màu sắc / phân loại trước khi thêm hoặc mua ngay.");
      return false;
    }
    if (isOutOfStock) {
      return false;
    }
    return true;
  };

  const buildCartPayload = () => ({
    productId: product.id,
    variantId: selectedVariant ? selectedVariant.id : null,
    quantity,
    snapshotPrice: activePrice,
    name: product.name,
    slug: product.slug,
    variantName: selectedVariant ? selectedVariant.name : null,
    thumbnailUrl: selectedVariant?.imageUrl || product.thumbnailUrl,
    maxStock: activeStock,
  });

  const handleAddToCart = () => {
    if (!ensureValidSelection()) return;
    addItem(buildCartPayload(), true);
  };

  const handleBuyNow = () => {
    if (!ensureValidSelection()) return;
    // Isolated Buy Now session — keeps localStorage["lemonade_cart"] completely intact
    setBuyNowItem(buildCartPayload());
    router.push("/checkout?mode=buy-now");
  };

  return (
    <div className="bg-[#FFF8EF] text-[#362720] pb-24 md:pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pt-6 sm:pt-10">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="text-xs sm:text-sm text-[#5F4B41] mb-6">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <Link href="/" className="hover:text-[#9A5138]">
                Trang chủ
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link href="/products" className="hover:text-[#9A5138]">
                Sản phẩm
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link
                href={`/products/category/${product.category.slug}`}
                className="hover:text-[#9A5138]"
              >
                {product.category.name}
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li className="text-[#362720] font-semibold truncate max-w-[220px] sm:max-w-none">
              {product.name}
            </li>
          </ol>
        </nav>

        {/* Above the Fold 2-Col */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left 6 Cols: Gallery */}
          <div className="lg:col-span-6 space-y-4">
            <div className="aspect-[4/5] w-full rounded-2xl overflow-hidden bg-[#FFFFFF] border border-[#E8D9C8] shadow-[0_2px_8px_rgba(54,39,32,0.06)]">
              <EditorialImage
                src={activeImageUrl}
                alt={selectedVariant ? `${product.name} - ${selectedVariant.name}` : product.name}
                loading="eager"
                width={720}
                height={900}
                className="w-full h-full object-cover"
              />
            </div>

            {galleryImages.length > 1 ? (
              <div className="flex gap-3 overflow-x-auto pb-1">
                {galleryImages.map((img) => {
                  const isActive = img.url === activeImageUrl;
                  return (
                    <button
                      key={img.url}
                      type="button"
                      onClick={() => setActiveImageUrl(img.url)}
                      aria-label={`Xem ảnh: ${img.alt}`}
                      className={`w-20 h-24 rounded-lg overflow-hidden bg-[#FFFFFF] border-2 shrink-0 cursor-pointer transition-all ${
                        isActive ? "border-[#362720]" : "border-[#E8D9C8] opacity-80 hover:opacity-100"
                      }`}
                    >
                      <EditorialImage
                        src={img.url}
                        alt={img.alt}
                        width={100}
                        height={120}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>

          {/* Right 6 Cols: Details & Purchase Box */}
          <div className="lg:col-span-6 space-y-6">
            <div>
              <Link
                href={`/products/category/${product.category.slug}`}
                className="text-xs font-semibold uppercase tracking-[0.08em] text-[#9A5138] hover:underline"
              >
                {product.category.name}
              </Link>
              <div className="flex items-start justify-between gap-3 mt-1.5">
                <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold text-[#362720] leading-tight">
                  {product.name}
                </h1>
                <button
                  type="button"
                  onClick={() => {
                    void toggleWishlist(product.id);
                  }}
                  aria-pressed={wishlisted}
                  aria-label={
                    wishlisted
                      ? `Bỏ ${product.name} khỏi danh sách yêu thích`
                      : `Thêm ${product.name} vào danh sách yêu thích`
                  }
                  className={`min-w-[44px] min-h-[44px] px-3 rounded-full border inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors cursor-pointer ${
                    wishlisted
                      ? "bg-[#F5D78E] border-[#C98064] text-[#9A5138]"
                      : "bg-[#FFFFFF] border-[#D8C3AE] text-[#362720] hover:bg-[#FAF1E4]"
                  }`}
                >
                  <Heart
                    className={`w-5 h-5 ${wishlisted ? "fill-[#9A5138] text-[#9A5138]" : ""}`}
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span className="hidden sm:inline text-xs font-semibold">
                    {wishlisted ? "Đã thích" : "Yêu thích"}
                  </span>
                </button>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-3 text-xs sm:text-sm text-[#5F4B41]">
                <span className="break-anywhere">
                  SKU: <strong className="text-[#362720]">{activeSku}</strong>
                </span>
                <span aria-hidden="true">•</span>
                {isOutOfStock ? (
                  <span className="rounded-full bg-[#FCECEC] text-[#A62B2B] border border-[#E8ACAC] px-2.5 py-0.5 text-xs font-semibold">
                    Hết hàng
                  </span>
                ) : (
                  <span className="rounded-full bg-[#EAF5EE] text-[#1E6B47] border border-[#A9D7BF] px-2.5 py-0.5 text-xs font-semibold tabular-nums">
                    Còn {activeStock} sản phẩm
                  </span>
                )}
              </div>
            </div>

            {/* Price */}
            <div className="flex items-baseline gap-3">
              <span className="text-2xl sm:text-3xl font-bold text-[#362720] tabular-nums">
                {formatVnd(activePrice)}
              </span>
              {product.compareAtPrice && product.compareAtPrice > activePrice ? (
                <span className="text-base text-[#5F4B41] line-through tabular-nums">
                  {formatVnd(product.compareAtPrice)}
                </span>
              ) : null}
            </div>

            <p className="text-sm sm:text-base text-[#5F4B41] leading-relaxed prose-measure">
              {product.shortDescription}
            </p>

            {/* Variant Selector */}
            {product.hasVariants && variants.length > 0 ? (
              <div className="pt-4 border-t border-[#E8D9C8]">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-sm font-semibold text-[#362720]">
                    Chọn màu sắc / phân loại{" "}
                    <span className="text-[#A62B2B]" aria-hidden="true">
                      *
                    </span>
                  </span>
                  {selectedVariant ? (
                    <span className="text-sm font-medium text-[#9A5138]">
                      {selectedVariant.name} ({selectedVariant.stockQuantity} sẵn có)
                    </span>
                  ) : (
                    <span className="text-xs text-[#5F4B41]">Chưa chọn phân loại</span>
                  )}
                </div>

                <div className="flex flex-wrap gap-2.5">
                  {variants.map((variant) => {
                    const isSelected = variant.id === selectedVariantId;
                    const variantOut = variant.stockQuantity <= 0;
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        onClick={() => handleSelectVariant(variant)}
                        aria-pressed={isSelected}
                        aria-label={`Chọn màu ${variant.name} - ${
                          variantOut ? "Hết hàng" : `Còn ${variant.stockQuantity} sản phẩm`
                        }`}
                        className={`min-h-[44px] px-3.5 py-2 rounded-full border text-sm font-medium inline-flex items-center gap-2 cursor-pointer transition-all ${
                          isSelected
                            ? "border-2 border-[#362720] bg-[#FAF1E4] text-[#362720] font-semibold"
                            : "border-[#D8C3AE] bg-[#FFFFFF] text-[#362720] hover:border-[#362720]"
                        } ${variantOut ? "opacity-60" : ""}`}
                      >
                        <span
                          className="w-5 h-5 rounded-full border border-[#362720]/30 shrink-0 relative flex items-center justify-center"
                          style={{ backgroundColor: variant.colorHex || "#E88B72" }}
                          aria-hidden="true"
                        >
                          {isSelected ? (
                            <Check className="w-3 h-3 text-[#362720] drop-shadow-[0_0_2px_#FFF8EF]" strokeWidth={3} />
                          ) : null}
                        </span>
                        <span>{variant.name}</span>
                        {variantOut ? (
                          <span className="text-xs text-[#A62B2B] font-semibold">(Hết)</span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>

                {variantWarning ? (
                  <p role="alert" className="mt-2.5 text-sm text-[#A62B2B] font-medium">
                    {variantWarning}
                  </p>
                ) : null}
              </div>
            ) : null}

            {/* Quantity & Primary CTAs */}
            <div ref={primaryCtaRef} className="pt-4 border-t border-[#E8D9C8] space-y-4">
              <div className="flex items-center gap-4 flex-wrap">
                <span className="text-sm font-semibold text-[#362720]">Số lượng:</span>
                <div className="inline-flex items-center border border-[#D8C3AE] rounded-lg bg-[#FFFFFF] h-11">
                  <button
                    type="button"
                    disabled={quantity <= 1 || isOutOfStock}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Giảm số lượng"
                    className="w-11 h-full flex items-center justify-center disabled:opacity-40 cursor-pointer"
                  >
                    <Minus className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                  </button>
                  <span
                    aria-live="polite"
                    className="px-4 text-sm font-semibold tabular-nums min-w-[44px] text-center"
                  >
                    {quantity}
                  </span>
                  <button
                    type="button"
                    disabled={quantity >= maxSelectableQty || isOutOfStock}
                    onClick={() => setQuantity((q) => Math.min(maxSelectableQty, q + 1))}
                    aria-label="Tăng số lượng"
                    className="w-11 h-full flex items-center justify-center disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                  </button>
                </div>
                {!isOutOfStock ? (
                  <span className="text-xs text-[#5F4B41]">
                    Tối đa {maxSelectableQty} sản phẩm
                  </span>
                ) : null}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={isOutOfStock}
                  onClick={handleAddToCart}
                  className="min-h-[52px] px-6 rounded-lg bg-[#362720] text-[#FFF8EF] hover:bg-[#4A362C] disabled:opacity-45 disabled:cursor-not-allowed text-sm sm:text-base font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ShoppingBag className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span>{isOutOfStock ? "Hết hàng" : "Thêm vào giỏ"}</span>
                </button>

                <button
                  type="button"
                  disabled={isOutOfStock}
                  onClick={handleBuyNow}
                  className="min-h-[52px] px-6 rounded-lg bg-[#F5D78E] text-[#362720] border border-[#C98064] hover:bg-[#EFC96E] disabled:opacity-45 disabled:cursor-not-allowed text-sm sm:text-base font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Zap className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span>Mua ngay</span>
                </button>
              </div>
            </div>

            {/* Key Attributes */}
            <dl className="grid grid-cols-2 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-[#FAF1E4] border border-[#E8D9C8] text-sm">
              <div>
                <dt className="text-xs text-[#5F4B41]">Thương hiệu</dt>
                <dd className="font-semibold text-[#362720] mt-0.5">{product.brand}</dd>
              </div>
              {product.volume ? (
                <div>
                  <dt className="text-xs text-[#5F4B41]">Dung tích / Khối lượng</dt>
                  <dd className="font-semibold text-[#362720] mt-0.5">{product.volume}</dd>
                </div>
              ) : null}
              {product.origin ? (
                <div>
                  <dt className="text-xs text-[#5F4B41]">Xuất xứ</dt>
                  <dd className="font-semibold text-[#362720] mt-0.5">{product.origin}</dd>
                </div>
              ) : null}
            </dl>
          </div>
        </div>

        {/* Below the Fold: Editorial Tabs */}
        <section aria-label="Thông tin chi tiết sản phẩm" className="mt-14 pt-10 border-t border-[#E8D9C8]">
          <div role="tablist" aria-label="Chi tiết sản phẩm" className="flex flex-wrap gap-2 border-b border-[#E8D9C8] pb-3">
            {[
              { id: "description" as DetailTab, label: "Mô tả chi tiết" },
              { id: "ingredients" as DetailTab, label: "Thành phần & Công dụng" },
              { id: "usage" as DetailTab, label: "Hướng dẫn & Bảo quản" },
            ].map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[44px] px-5 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                    active
                      ? "bg-[#362720] text-[#FFF8EF]"
                      : "bg-[#FAF1E4] text-[#362720] hover:bg-[#F5D78E]/50"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="mt-6 rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] p-6 sm:p-8">
            {activeTab === "description" ? (
              <div className="space-y-4 prose-measure text-sm sm:text-base text-[#362720] leading-relaxed">
                <p className="whitespace-pre-line">{product.description}</p>
                {product.packaging ? (
                  <p className="text-sm text-[#5F4B41]">
                    <strong className="text-[#362720]">Quy cách đóng gói:</strong> {product.packaging}
                  </p>
                ) : null}
              </div>
            ) : null}

            {activeTab === "ingredients" ? (
              <div className="space-y-5 prose-measure text-sm sm:text-base leading-relaxed">
                {product.benefits ? (
                  <div>
                    <h3 className="font-display text-2xl font-semibold text-[#362720] mb-2">
                      Công dụng nổi bật
                    </h3>
                    <p className="text-[#5F4B41] whitespace-pre-line">{product.benefits}</p>
                  </div>
                ) : null}
                <div>
                  <h3 className="font-display text-2xl font-semibold text-[#362720] mb-2">
                    Bảng thành phần tham khảo
                  </h3>
                  <p className="text-[#5F4B41] whitespace-pre-line">
                    {product.ingredients || "Thông tin thành phần được in đầy đủ trên bao bì sản phẩm."}
                  </p>
                </div>
              </div>
            ) : null}

            {activeTab === "usage" ? (
              <div className="space-y-5 prose-measure text-sm sm:text-base leading-relaxed">
                <div>
                  <h3 className="font-display text-2xl font-semibold text-[#362720] mb-2">
                    Hướng dẫn sử dụng
                  </h3>
                  <p className="text-[#5F4B41] whitespace-pre-line">
                    {product.usageGuide || "Sử dụng trực tiếp trên vùng da cần trang điểm sau bước dưỡng ẩm."}
                  </p>
                </div>
                <div>
                  <h3 className="font-display text-2xl font-semibold text-[#362720] mb-2">
                    Bảo quản
                  </h3>
                  <p className="text-[#5F4B41] whitespace-pre-line">
                    {product.storageGuide || "Bảo quản nơi khô ráo, thoáng mát, tránh ánh nắng trực tiếp và đậy kín nắp sau khi dùng."}
                  </p>
                </div>
              </div>
            ) : null}
          </div>
        </section>

        {/* Recommended Complementary Products */}
        {data.recommendedTogether && data.recommendedTogether.length > 0 ? (
          <RecommendedTogetherSection
            title="Hoàn thiện bộ trang điểm của bạn"
            initialProducts={data.recommendedTogether}
          />
        ) : null}

        {/* Verified Purchase Product Reviews */}
        <ProductReviewsSection
          productSlug={product.slug}
          initialSummary={data.reviewSummary}
        />

        {/* Related Products */}
        {relatedProducts.length > 0 ? (
          <section aria-labelledby="related-heading" className="mt-14 pt-10 border-t border-[#E8D9C8]">
            <h2
              id="related-heading"
              className="font-display text-3xl font-semibold text-[#362720] mb-6"
            >
              Sản phẩm liên quan
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {relatedProducts.slice(0, 4).map((rel) => (
                <ProductCard key={rel.id} product={rel} compact />
              ))}
            </div>
          </section>
        ) : null}

        <RecentlyViewedStrip excludeProductId={product.id} />
      </div>

      {/* Mobile Sticky Add-to-Cart Bar (<768px) */}
      {showStickyBar && !isDrawerOpen ? (
        <div className="fixed inset-x-0 bottom-0 z-30 md:hidden bg-[#FFF8EF] border-t border-[#E8D9C8] shadow-[0_-4px_16px_rgba(54,39,32,0.08)] px-4 pt-2.5 pb-[calc(12px+env(safe-area-inset-bottom))]">
          <div className="flex items-center justify-between gap-2 text-xs mb-2">
            <span className="truncate font-medium text-[#5F4B41]">
              {selectedVariant ? `${product.name} — ${selectedVariant.name}` : product.name}
            </span>
            <span className="font-bold text-[#362720] tabular-nums shrink-0">
              {formatVnd(activePrice)}
            </span>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={isOutOfStock}
              onClick={handleAddToCart}
              className="flex-1 min-h-[44px] rounded-lg bg-[#362720] text-[#FFF8EF] disabled:opacity-45 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
              <span>{isOutOfStock ? "Hết hàng" : "Thêm vào giỏ"}</span>
            </button>
            <button
              type="button"
              disabled={isOutOfStock}
              onClick={handleBuyNow}
              className="flex-1 min-h-[44px] rounded-lg bg-[#F5D78E] text-[#362720] border border-[#C98064] disabled:opacity-45 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
              <span>Mua ngay</span>
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
