"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, History } from "lucide-react";
import type { ProductSummary } from "@/types/api";
import { fetchProducts } from "@/lib/api-client";
import {
  filterActiveRecentlyViewed,
  getRecentlyViewed,
} from "@/lib/recently-viewed";
import { ProductCard } from "@/components/products/ProductCard";

interface RecentlyViewedStripProps {
  excludeProductId?: string;
  className?: string;
}

export function RecentlyViewedStrip({
  excludeProductId,
  className = "",
}: RecentlyViewedStripProps) {
  const [products, setProducts] = useState<ProductSummary[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const entries = getRecentlyViewed().filter(
      (item) => !excludeProductId || item.id !== excludeProductId
    );
    if (entries.length === 0) {
      setProducts([]);
      setLoaded(true);
      return;
    }

    let active = true;
    fetchProducts({ pageSize: 48 })
      .then((res) => {
        if (!active) return;
        const resolved = filterActiveRecentlyViewed(
          entries,
          res.items,
          excludeProductId
        );
        setProducts(resolved);
      })
      .catch(() => {
        if (!active) return;
        setProducts([]);
      })
      .finally(() => {
        if (active) setLoaded(true);
      });

    return () => {
      active = false;
    };
  }, [excludeProductId]);

  if (!loaded || products.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="recently-viewed-heading"
      className={`mt-14 pt-10 border-t border-[#E8D9C8] ${className}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.06em] text-[#9A5138] mb-1.5">
            <History className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
            <span>Đã xem gần đây</span>
          </p>
          <h2
            id="recently-viewed-heading"
            className="font-display text-2xl sm:text-3xl font-semibold text-[#362720]"
          >
            Sản phẩm bạn vừa xem
          </h2>
        </div>

        <Link
          href="/products"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#362720] hover:text-[#9A5138] transition-colors whitespace-nowrap"
        >
          <span>Khám phá thêm</span>
          <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
        </Link>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-3 snap-x snap-mandatory sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:overflow-visible sm:pb-0">
        {products.slice(0, 12).map((product) => (
          <div
            key={product.id}
            className="w-[240px] shrink-0 snap-start sm:w-auto sm:shrink"
          >
            <ProductCard product={product} compact />
          </div>
        ))}
      </div>
    </section>
  );
}
