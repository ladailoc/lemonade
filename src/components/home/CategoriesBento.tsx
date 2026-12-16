import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { CategoryItem } from "@/types/api";
import { RevealSection } from "@/components/ui/RevealSection";
import { EditorialImage } from "@/components/ui/EditorialImage";
import { StatusBanner } from "@/components/ui/StatusBanner";

function getCategoryFallbackImage(category: CategoryItem, index: number): string {
  if (category.imageUrl) return category.imageUrl;
  const lower = `${category.slug} ${category.name}`.toLowerCase();
  if (lower.includes("son") || lower.includes("lip")) {
    return "/images/categories/cat-lips.png";
  }
  if (lower.includes("mắt") || lower.includes("eye") || lower.includes("mascara")) {
    return "/images/categories/cat-eyes.png";
  }
  if (lower.includes("mặt") || lower.includes("face") || lower.includes("phấn")) {
    return "/images/categories/cat-face.png";
  }
  const byIndex = [
    "/images/categories/cat-lips.png",
    "/images/categories/cat-face.png",
    "/images/categories/cat-eyes.png",
  ];
  return byIndex[index % byIndex.length];
}

export function CategoriesBento({
  categories,
  error,
}: {
  categories: CategoryItem[];
  error?: string | null;
}) {
  const primary = categories[0];
  const secondary = categories.slice(1, 3);
  const additional = categories.slice(3);

  return (
    <RevealSection
      id="sec-categories"
      aria-labelledby="categories-heading"
      className="bg-[#FFFFFF] text-[#362720] py-12 sm:py-16 lg:py-24"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 sm:mb-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#9A5138] mb-2">
              Danh mục sản phẩm
            </p>
            <h2
              id="categories-heading"
              className="font-display text-3xl sm:text-4xl font-semibold text-[#362720]"
            >
              Khám phá theo dòng sản phẩm
            </h2>
          </div>
          <Link
            href="/products"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#362720] hover:text-[#9A5138] transition-colors whitespace-nowrap"
          >
            <span>Xem toàn bộ cửa hàng</span>
            <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          </Link>
        </div>

        {error ? (
          <StatusBanner tone="warning" message={error} />
        ) : categories.length === 0 ? (
          <StatusBanner
            tone="info"
            message="Hiện chưa có danh mục sản phẩm nào được hiển thị."
          />
        ) : (
          <div className="space-y-6">
            {/* Hero Bento: First 3 Categories */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Featured 3:4 Tile */}
              {primary ? (
                <Link
                  href={`/products/category/${primary.slug}`}
                  className={`${
                    secondary.length > 0 ? "lg:col-span-6" : "lg:col-span-12"
                  } group relative rounded-2xl overflow-hidden bg-[#FAF1E4] border border-[#E8D9C8] aspect-[3/4] block`}
                >
                  <EditorialImage
                    src={getCategoryFallbackImage(primary, 0)}
                    alt={`${primary.name} — Danh mục mỹ phẩm LEMONADE`}
                    width={720}
                    height={960}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-x-4 bottom-4 rounded-xl bg-[#FFF8EF]/95 backdrop-blur-sm border border-[#E8D9C8] p-4 sm:p-5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#362720]">
                        {primary.name}
                      </h3>
                      <p className="text-sm text-[#5F4B41] mt-0.5 tabular-nums">
                        {primary.activeProductCount} sản phẩm sẵn có
                      </p>
                    </div>
                    <span className="w-11 h-11 rounded-full bg-[#F5D78E] text-[#362720] flex items-center justify-center shrink-0">
                      <ArrowRight className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              ) : null}

              {/* Right 2 Stacked 16:10 Tiles */}
              {secondary.length > 0 ? (
                <div className="lg:col-span-6 flex flex-col gap-6">
                  {secondary.map((cat, idx) => (
                    <Link
                      key={cat.id}
                      href={`/products/category/${cat.slug}`}
                      className="group relative rounded-2xl overflow-hidden bg-[#FAF1E4] border border-[#E8D9C8] aspect-[16/10] lg:flex-1 block"
                    >
                      <EditorialImage
                        src={getCategoryFallbackImage(cat, idx + 1)}
                        alt={`${cat.name} — Danh mục mỹ phẩm LEMONADE`}
                        width={720}
                        height={450}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                      <div className="absolute inset-x-4 bottom-4 rounded-xl bg-[#FFF8EF]/95 backdrop-blur-sm border border-[#E8D9C8] p-4 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#362720]">
                            {cat.name}
                          </h3>
                          <p className="text-xs sm:text-sm text-[#5F4B41] mt-0.5 tabular-nums">
                            {cat.activeProductCount} sản phẩm • Khám phá ngay
                          </p>
                        </div>
                        <span className="w-10 h-10 rounded-full bg-[#F5B8A6] text-[#362720] flex items-center justify-center shrink-0">
                          <ArrowRight className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : null}
            </div>

            {/* Additional Dynamic Categories (Categories 4-6+) */}
            {additional.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {additional.map((cat, idx) => (
                  <Link
                    key={cat.id}
                    href={`/products/category/${cat.slug}`}
                    className="group relative rounded-2xl overflow-hidden bg-[#FAF1E4] border border-[#E8D9C8] aspect-[4/5] block"
                  >
                    <EditorialImage
                      src={getCategoryFallbackImage(cat, idx + 3)}
                      alt={`${cat.name} — Danh mục mỹ phẩm LEMONADE`}
                      width={540}
                      height={675}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <div className="absolute inset-x-4 bottom-4 rounded-xl bg-[#FFF8EF]/95 backdrop-blur-sm border border-[#E8D9C8] p-4 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#362720] truncate">
                          {cat.name}
                        </h3>
                        <p className="text-xs sm:text-sm text-[#5F4B41] mt-0.5 tabular-nums">
                          {cat.activeProductCount} sản phẩm • Khám phá ngay
                        </p>
                      </div>
                      <span
                        className={`w-10 h-10 rounded-full text-[#362720] flex items-center justify-center shrink-0 ${
                          idx % 2 === 0 ? "bg-[#F5D78E]" : "bg-[#F5B8A6]"
                        }`}
                      >
                        <ArrowRight className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            ) : null}
          </div>
        )}
      </div>
    </RevealSection>
  );
}
