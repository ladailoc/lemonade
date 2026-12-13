import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ProductSummary } from "@/types/api";
import { RevealSection } from "@/components/ui/RevealSection";
import { ProductCard } from "@/components/products/ProductCard";
import { StatusBanner } from "@/components/ui/StatusBanner";

export function NewArrivalsStagger({
  products,
  error,
}: {
  products: ProductSummary[];
  error?: string | null;
}) {
  return (
    <RevealSection
      id="sec-new-arrivals"
      aria-labelledby="new-arrivals-heading"
      className="bg-[#FFFFFF] text-[#362720] py-12 sm:py-16 lg:py-24"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 sm:mb-12">
          <div>
            <span className="inline-block rounded-full bg-[#F5D78E] text-[#362720] px-3 py-1 text-xs font-semibold mb-2">
              Hàng mới về
            </span>
            <h2
              id="new-arrivals-heading"
              className="font-display text-3xl sm:text-4xl font-semibold text-[#362720]"
            >
              Sắc màu vừa ra mắt
            </h2>
          </div>
          <Link
            href="/products?sort=newest"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#362720] hover:text-[#9A5138] transition-colors whitespace-nowrap"
          >
            <span>Xem hàng mới</span>
            <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          </Link>
        </div>

        {error ? (
          <StatusBanner tone="warning" message={error} />
        ) : products.length === 0 ? (
          <StatusBanner tone="info" message="Hiện chưa có sản phẩm mới nào." />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-start">
            {products.map((product, index) => (
              <div
                key={product.id}
                className={index % 2 === 1 ? "md:mt-8" : ""}
              >
                <ProductCard product={product} />
              </div>
            ))}
          </div>
        )}
      </div>
    </RevealSection>
  );
}
