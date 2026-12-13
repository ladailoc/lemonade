"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { CategoryItem, ProductSummary } from "@/types/api";
import { formatVnd } from "@/lib/formatters";
import { RevealSection } from "@/components/ui/RevealSection";
import { EditorialImage } from "@/components/ui/EditorialImage";

const SHADE_PREVIEW_MAP: Record<string, Array<{ label: string; hex: string }>> = {
  lip: [
    { label: "Đào San Hô", hex: "#E88B72" },
    { label: "Cam Đất Ấm", hex: "#C9725B" },
    { label: "Hồng Gạo", hex: "#D68E8A" },
  ],
  face: [
    { label: "Sáng Tự Nhiên", hex: "#F3D6BD" },
    { label: "Trung Tính Ấm", hex: "#E5BE9E" },
    { label: "Hồng Đào Rạng Rỡ", hex: "#F0A899" },
  ],
  eye: [
    { label: "Nâu Espresso", hex: "#4D382E" },
    { label: "Vàng Bơ Ánh Nhũ", hex: "#EBC878" },
    { label: "Nâu Hạt Dẻ", hex: "#8F6552" },
  ],
};

function getShadeMoods(slug: string, name: string) {
  const text = `${slug} ${name}`.toLowerCase();
  if (text.includes("son") || text.includes("môi")) return SHADE_PREVIEW_MAP.lip;
  if (text.includes("mắt") || text.includes("eye") || text.includes("mascara")) {
    return SHADE_PREVIEW_MAP.eye;
  }
  return SHADE_PREVIEW_MAP.face;
}

export function ShadeStorySection({
  categories,
  products,
}: {
  categories: CategoryItem[];
  products: ProductSummary[];
}) {
  const tabs = useMemo(
    () =>
      categories.length > 0
        ? categories.slice(0, 3)
        : [
            { id: "c1", name: "Son môi", slug: "son-moi", description: null, imageUrl: null, sortOrder: 1, activeProductCount: 5 },
            { id: "c2", name: "Trang điểm mặt", slug: "trang-diem-mat", description: null, imageUrl: null, sortOrder: 2, activeProductCount: 5 },
          ],
    [categories]
  );

  const [activeSlug, setActiveSlug] = useState<string>(tabs[0]?.slug || "son-moi");

  const activeCategory = tabs.find((c) => c.slug === activeSlug) || tabs[0];
  const filteredProducts = useMemo(() => {
    const matched = products.filter((p) => p.category.slug === activeCategory?.slug);
    return (matched.length > 0 ? matched : products).slice(0, 3);
  }, [products, activeCategory]);

  const moods = getShadeMoods(activeCategory?.slug || "", activeCategory?.name || "");

  return (
    <RevealSection
      id="sec-shade-story"
      aria-labelledby="shade-story-heading"
      className="bg-[#F5D78E] text-[#362720] py-12 sm:py-16 lg:py-24"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8 sm:mb-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#362720]/80 mb-2">
              Tông màu &amp; Kết cấu
            </p>
            <h2
              id="shade-story-heading"
              className="font-display text-3xl sm:text-4xl font-semibold text-[#362720]"
            >
              Chọn sắc độ phù hợp làn da bạn
            </h2>
          </div>

          {/* Interactive Category Switcher */}
          <div role="tablist" aria-label="Danh mục sắc độ" className="flex flex-wrap gap-2">
            {tabs.map((cat) => {
              const selected = cat.slug === activeCategory?.slug;
              return (
                <button
                  key={cat.id}
                  role="tab"
                  type="button"
                  aria-selected={selected}
                  onClick={() => setActiveSlug(cat.slug)}
                  className={`min-h-[44px] px-4 rounded-full text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    selected
                      ? "bg-[#362720] text-[#FFF8EF]"
                      : "bg-[#FFF8EF]/70 text-[#362720] border border-[#362720]/30 hover:bg-[#FFF8EF]"
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Shade Mood Strip */}
        <div className="mb-8 rounded-xl bg-[#FFF8EF]/85 border border-[#C98064]/40 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#9A5138]">
              Sắc độ gợi ý ({activeCategory?.name}):
            </span>
            <div className="flex flex-wrap items-center gap-4">
              {moods.map((m) => (
                <div key={m.label} className="inline-flex items-center gap-2 text-sm font-medium">
                  <span
                    className="w-5 h-5 rounded-full border border-[#362720]/40 shrink-0"
                    style={{ backgroundColor: m.hex }}
                    aria-hidden="true"
                  />
                  <span>{m.label}</span>
                </div>
              ))}
            </div>
          </div>

          <Link
            href={`/products/category/${activeCategory?.slug || "son-moi"}`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#362720] hover:text-[#9A5138] whitespace-nowrap"
          >
            <span>Xem toàn bộ {activeCategory?.name}</span>
            <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          </Link>
        </div>

        {/* Product Swatch Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {filteredProducts.map((product) => (
            <Link
              key={product.id}
              href={`/products/${product.slug}`}
              className="group bg-[#FFF8EF] rounded-xl border border-[#C98064]/40 p-4 flex items-center gap-4 hover-lift"
            >
              <div className="w-24 h-28 rounded-lg overflow-hidden bg-[#FAF1E4] shrink-0">
                <EditorialImage
                  src={product.thumbnailUrl}
                  alt={product.name}
                  width={144}
                  height={168}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#9A5138] truncate">
                  {product.category.name}
                </p>
                <h3 className="font-display text-xl font-semibold text-[#362720] line-clamp-2 mt-0.5">
                  {product.name}
                </h3>
                <p className="text-sm font-bold text-[#362720] tabular-nums mt-2">
                  {formatVnd(product.price)}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </RevealSection>
  );
}
