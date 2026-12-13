import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ProductSummary } from "@/types/api";
import { RevealSection } from "@/components/ui/RevealSection";
import { ProductCard } from "@/components/products/ProductCard";
import { StatusBanner } from "@/components/ui/StatusBanner";

export function BestSellersSection({
  products,
  error,
}: {
  products: ProductSummary[];
  error?: string | null;
}) {
  return (
    <RevealSection
      id="sec-best-sellers"
      aria-labelledby="best-sellers-heading"
      className="bg-[#FFF8EF] text-[#362720] py-12 sm:py-16 lg:py-24 border-y border-[#E8D9C8]/70"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 sm:mb-10">
          <div>
            <h2
              id="best-sellers-heading"
              className="font-display text-3xl sm:text-4xl font-semibold text-[#362720]"
            >
              Sản phẩm nổi bật
            </h2>
            <p className="text-sm sm:text-base text-[#5F4B41] mt-1.5">
              Những lựa chọn được yêu thích nhất cho lớp trang điểm tự nhiên hằng ngày.
            </p>
          </div>
          <Link
            href="/products?sort=featured"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#362720] hover:text-[#9A5138] transition-colors whitespace-nowrap"
          >
            <span>Xem tất cả</span>
            <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          </Link>
        </div>

        {error ? (
          <StatusBanner tone="warning" message={error} />
        ) : products.length === 0 ? (
          <StatusBanner
            tone="info"
            message="Chưa có sản phẩm nổi bật nào được kích hoạt."
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </RevealSection>
  );
}
