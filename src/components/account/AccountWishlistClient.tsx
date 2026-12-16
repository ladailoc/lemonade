"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Heart, Trash2 } from "lucide-react";
import { useWishlist } from "@/store/wishlist-context";
import { AccountShell } from "@/components/account/AccountShell";
import { ProductCard, ProductCardSkeleton } from "@/components/products/ProductCard";
import { StatusBanner } from "@/components/ui/StatusBanner";

export function AccountWishlistClient() {
  const {
    wishlistProducts,
    isLoading,
    error,
    removeFromWishlist,
    refreshWishlist,
  } = useWishlist();

  return (
    <AccountShell
      title="Sản phẩm yêu thích"
      subtitle="Danh sách sản phẩm bạn đã lưu để dễ dàng thêm vào giỏ hàng bất cứ lúc nào."
    >
      <div className="space-y-5">
        {error ? (
          <StatusBanner
            tone="error"
            message={error}
            onRetry={() => {
              void refreshWishlist();
            }}
          />
        ) : null}

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((idx) => (
              <ProductCardSkeleton key={idx} />
            ))}
          </div>
        ) : wishlistProducts.length === 0 ? (
          <div className="rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] p-10 text-center flex flex-col items-center">
            <div className="w-14 h-14 rounded-full bg-[#FAF1E4] border border-[#E8D9C8] flex items-center justify-center mb-4">
              <Heart className="w-6 h-6 text-[#9A5138]" strokeWidth={1.5} aria-hidden="true" />
            </div>
            <h2 className="font-display text-2xl font-semibold text-[#362720]">
              Danh sách yêu thích đang trống
            </h2>
            <p className="text-sm text-[#5F4B41] mt-1.5 max-w-[44ch]">
              Nhấn biểu tượng trái tim trên sản phẩm bất kỳ để lưu lại những món mỹ phẩm bạn yêu thích.
            </p>
            <Link
              href="/products"
              className="mt-5 min-h-[44px] px-6 rounded-lg bg-[#362720] text-[#FFF8EF] hover:bg-[#4A362C] text-sm font-semibold inline-flex items-center gap-2"
            >
              <span>Khám phá sản phẩm</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {wishlistProducts.map((product) => (
              <div key={product.id} className="flex flex-col gap-2">
                <ProductCard product={product} compact />
                <button
                  type="button"
                  onClick={() => {
                    void removeFromWishlist(product.id);
                  }}
                  className="w-full min-h-[44px] rounded-lg border border-[#E8D9C8] bg-[#FFFFFF] hover:bg-[#FCECEC] hover:border-[#E8ACAC] text-xs font-semibold text-[#A62B2B] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                  <span>Xóa khỏi yêu thích</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </AccountShell>
  );
}
