"use client";

import React from "react";
import Link from "next/link";
import { Heart, ShoppingBag } from "lucide-react";
import type { ProductSummary } from "@/types/api";
import { formatVnd } from "@/lib/formatters";
import { useCart } from "@/store/cart-store";
import { useWishlist } from "@/store/wishlist-context";
import { EditorialImage } from "@/components/ui/EditorialImage";

export function ProductCard({
  product,
  compact = false,
}: {
  product: ProductSummary;
  compact?: boolean;
}) {
  const { addItem } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const isOutOfStock = product.totalStock <= 0;
  const wishlisted = isWishlisted(product.id);

  const handleQuickAdd = () => {
    if (isOutOfStock) return;
    if (product.hasVariants) {
      // Products with variants require explicit shade selection on PDP
      return;
    }
    addItem(
      {
        productId: product.id,
        variantId: null,
        quantity: 1,
        snapshotPrice: product.price,
        name: product.name,
        slug: product.slug,
        variantName: null,
        thumbnailUrl: product.thumbnailUrl,
        maxStock: product.totalStock,
      },
      true
    );
  };

  return (
    <article className="group bg-[#FFFFFF] rounded-xl border border-[#E8D9C8] overflow-hidden flex flex-col hover-lift shadow-[0_2px_8px_rgba(54,39,32,0.06)] min-w-0">
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#FAF1E4]">
        <Link
          href={`/products/${product.slug}`}
          className="block w-full h-full"
        >
          <EditorialImage
            src={product.thumbnailUrl}
            alt={product.name}
            width={480}
            height={600}
            className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
          />
          <div className="absolute top-3 left-3 pr-12 flex flex-wrap gap-1.5">
            {product.isNew ? (
              <span className="rounded-full bg-[#F5D78E] text-[#362720] px-2.5 py-0.5 text-xs font-semibold border border-[#C98064]/40">
                Mới
              </span>
            ) : null}
            {!product.isNew && product.isFeatured ? (
              <span className="rounded-full bg-[#F5B8A6] text-[#362720] px-2.5 py-0.5 text-xs font-semibold">
                Nổi bật
              </span>
            ) : null}
            {isOutOfStock ? (
              <span className="rounded-full bg-[#FCECEC] text-[#A62B2B] border border-[#E8ACAC] px-2.5 py-0.5 text-xs font-semibold">
                Hết hàng
              </span>
            ) : null}
          </div>
        </Link>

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
          className={`absolute top-2.5 right-2.5 z-10 w-11 h-11 rounded-full border flex items-center justify-center shadow-sm transition-colors cursor-pointer ${
            wishlisted
              ? "bg-[#F5D78E] border-[#C98064] text-[#9A5138]"
              : "bg-[#FFF8EF]/95 border-[#E8D9C8] text-[#362720] hover:bg-[#F5D78E]"
          }`}
        >
          <Heart
            className={`w-5 h-5 ${wishlisted ? "fill-[#9A5138] text-[#9A5138]" : ""}`}
            strokeWidth={1.75}
            aria-hidden="true"
          />
        </button>
      </div>

      <div className={`${compact ? "p-3.5" : "p-4 sm:p-5"} flex flex-col flex-1 min-w-0`}>
        <Link
          href={`/products/category/${product.category.slug}`}
          className="text-xs font-semibold uppercase tracking-[0.06em] text-[#9A5138] hover:underline mb-1 truncate"
        >
          {product.category.name}
        </Link>
        <h3 className="font-display text-lg sm:text-xl font-semibold text-[#362720] leading-snug line-clamp-2 min-h-[2.75rem]">
          <Link href={`/products/${product.slug}`} className="hover:text-[#9A5138] transition-colors">
            {product.name}
          </Link>
        </h3>
        {!compact ? (
          <p className="text-sm text-[#5F4B41] line-clamp-2 mt-1.5 leading-relaxed">
            {product.shortDescription}
          </p>
        ) : null}

        <div className="mt-auto pt-4 flex flex-col gap-3">
          <div className="flex items-baseline gap-2 flex-wrap">
            <span className="text-base sm:text-lg font-bold text-[#362720] tabular-nums">
              {formatVnd(product.price)}
            </span>
            {product.compareAtPrice && product.compareAtPrice > product.price ? (
              <span className="text-xs sm:text-sm text-[#5F4B41] line-through tabular-nums">
                {formatVnd(product.compareAtPrice)}
              </span>
            ) : null}
          </div>

          {product.hasVariants ? (
            <Link
              href={`/products/${product.slug}`}
              className="w-full min-h-[44px] rounded-lg border border-[#362720] text-[#362720] hover:bg-[#362720] hover:text-[#FFF8EF] text-sm font-semibold flex items-center justify-center gap-2 transition-colors px-3 py-2 text-center"
            >
              <span>Chọn màu sắc</span>
            </Link>
          ) : (
            <button
              type="button"
              disabled={isOutOfStock}
              onClick={handleQuickAdd}
              className="w-full min-h-[44px] rounded-lg bg-[#362720] text-[#FFF8EF] hover:bg-[#4A362C] disabled:opacity-45 disabled:cursor-not-allowed text-sm font-semibold flex items-center justify-center gap-2 transition-colors px-3 py-2 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>{isOutOfStock ? "Hết hàng" : "Thêm vào giỏ"}</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="bg-[#FFFFFF] rounded-xl border border-[#E8D9C8] overflow-hidden flex flex-col animate-pulse"
    >
      <div className="aspect-[4/5] w-full bg-[#F3E6D6]" />
      <div className="p-4 sm:p-5 space-y-3">
        <div className="h-3 w-20 rounded bg-[#F3E6D6]" />
        <div className="h-5 w-full rounded bg-[#F3E6D6]" />
        <div className="h-5 w-3/4 rounded bg-[#F3E6D6]" />
        <div className="h-5 w-24 rounded bg-[#F3E6D6] mt-4" />
        <div className="h-11 w-full rounded-lg bg-[#F3E6D6]" />
      </div>
    </div>
  );
}
