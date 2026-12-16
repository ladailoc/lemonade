"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Check, ShoppingBag, Sparkles } from "lucide-react";
import { useCart } from "@/store/cart-store";
import { fetchCartRecommendations } from "@/lib/api-client";
import { formatVnd } from "@/lib/formatters";
import type { RecommendedProductItem } from "@/types/api";
import { EditorialImage } from "@/components/ui/EditorialImage";

export function RecommendedTogetherSection({
  title = "Hoàn thiện bộ trang điểm của bạn",
  initialProducts,
  cartProductIds,
}: {
  title?: string;
  initialProducts?: RecommendedProductItem[];
  cartProductIds?: string[];
}) {
  const { addItem, openDrawer } = useCart();
  const [products, setProducts] = useState<RecommendedProductItem[]>(initialProducts ?? []);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    () => new Set((initialProducts ?? []).map((p) => p.id))
  );
  const [variantSelections, setVariantSelections] = useState<Record<string, string>>({});
  const [addedBanner, setAddedBanner] = useState<string | null>(null);

  const cartIdsKey = (cartProductIds ?? []).join(",");

  useEffect(() => {
    if (initialProducts) {
      setProducts(initialProducts);
      setSelectedIds(new Set(initialProducts.map((p) => p.id)));
      return;
    }
    if (!cartProductIds || cartProductIds.length === 0) {
      setProducts([]);
      return;
    }
    let active = true;
    fetchCartRecommendations(cartProductIds)
      .then((res) => {
        if (!active) return;
        const list = res.items ?? [];
        setProducts(list);
        setSelectedIds(new Set(list.map((p) => p.id)));
      })
      .catch(() => {
        // Keep silent if recommendation fetch fails
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialProducts, cartIdsKey]);

  const resolvedSelections = useMemo(() => {
    const map = new Map<
      string,
      {
        unitPrice: number;
        variantId: string | null;
        variantName: string | null;
        maxStock: number;
        needsVariantChoice: boolean;
      }
    >();

    for (const p of products) {
      const activeVariants = (p.variants ?? []).filter((v) => v.stockQuantity > 0);
      if (p.hasVariants && activeVariants.length > 0) {
        const chosenId = variantSelections[p.id] ?? activeVariants[0]?.id ?? "";
        const chosen = activeVariants.find((v) => v.id === chosenId) ?? activeVariants[0];
        map.set(p.id, {
          unitPrice: chosen ? chosen.effectivePrice : p.price,
          variantId: chosen ? chosen.id : null,
          variantName: chosen ? chosen.name : null,
          maxStock: chosen ? chosen.stockQuantity : 0,
          needsVariantChoice: !chosen,
        });
      } else {
        map.set(p.id, {
          unitPrice: p.price,
          variantId: null,
          variantName: null,
          maxStock: p.totalStock,
          needsVariantChoice: p.hasVariants,
        });
      }
    }
    return map;
  }, [products, variantSelections]);

  if (products.length === 0) return null;

  const selectedList = products.filter((p) => selectedIds.has(p.id));
  const totalSelectedAmount = selectedList.reduce(
    (sum, p) => sum + (resolvedSelections.get(p.id)?.unitPrice ?? p.price),
    0
  );

  const toggleProduct = (id: string) => {
    setAddedBanner(null);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleAddSelected = () => {
    let addedCount = 0;
    for (const p of selectedList) {
      const info = resolvedSelections.get(p.id);
      if (!info || info.maxStock <= 0 || info.needsVariantChoice) continue;
      addItem({
        productId: p.id,
        variantId: info.variantId,
        slug: p.slug,
        name: p.name,
        variantName: info.variantName,
        thumbnailUrl: p.thumbnailUrl,
        snapshotPrice: info.unitPrice,
        maxStock: info.maxStock,
        quantity: 1,
      });
      addedCount += 1;
    }
    if (addedCount > 0) {
      setAddedBanner(`Đã thêm ${addedCount} sản phẩm bổ trợ vào giỏ hàng.`);
      openDrawer();
    }
  };

  return (
    <section
      aria-label={title}
      className="mt-12 rounded-2xl bg-[#FAF1E4] border border-[#E8D9C8] p-5 sm:p-7 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.06em] text-[#9A5138]">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Gợi ý kết hợp hoàn hảo</span>
          </span>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#362720] mt-0.5">
            {title}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="text-right">
            <p className="text-xs text-[#5F4B41]">Tổng cộng đã chọn</p>
            <p className="text-lg font-bold text-[#9A5138] tabular-nums">
              {formatVnd(totalSelectedAmount)}
            </p>
          </div>
          <button
            type="button"
            disabled={selectedList.length === 0}
            onClick={handleAddSelected}
            className="min-h-[44px] px-5 rounded-lg bg-[#362720] text-[#FFF8EF] hover:bg-[#4A362C] disabled:opacity-45 text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" aria-hidden="true" />
            <span>Thêm {selectedList.length} món vào giỏ</span>
          </button>
        </div>
      </div>

      {addedBanner ? (
        <p className="text-xs font-semibold text-[#1E6B47] flex items-center gap-1.5">
          <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{addedBanner}</span>
        </p>
      ) : null}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {products.map((p) => {
          const checked = selectedIds.has(p.id);
          const info = resolvedSelections.get(p.id);
          const activeVariants = (p.variants ?? []).filter((v) => v.stockQuantity > 0);

          return (
            <div
              key={p.id}
              className={`rounded-xl border p-4 bg-[#FFFFFF] flex flex-col justify-between gap-3 transition-colors ${
                checked ? "border-[#362720]" : "border-[#E8D9C8] opacity-75"
              }`}
            >
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleProduct(p.id)}
                  aria-label={`Chọn ${p.name}`}
                  className="mt-1 w-4 h-4 accent-[#362720] shrink-0 cursor-pointer"
                />
                <Link
                  href={`/products/${p.slug}`}
                  className="w-16 h-20 rounded-lg overflow-hidden bg-[#FAF1E4] border border-[#E8D9C8] shrink-0 block"
                >
                  <EditorialImage
                    src={p.thumbnailUrl}
                    alt={p.name}
                    width={72}
                    height={90}
                    className="w-full h-full object-cover"
                  />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/products/${p.slug}`}
                    className="text-sm font-semibold text-[#362720] hover:text-[#9A5138] line-clamp-2"
                  >
                    {p.name}
                  </Link>
                  <p className="text-xs text-[#9A5138] font-bold mt-1 tabular-nums">
                    {formatVnd(info?.unitPrice ?? p.price)}
                  </p>
                  <p className="text-[11px] text-[#1E6B47] mt-0.5">
                    Còn hàng ({info?.maxStock ?? p.totalStock})
                  </p>
                </div>
              </div>

              {p.hasVariants && activeVariants.length > 0 ? (
                <select
                  aria-label={`Chọn phân loại cho ${p.name}`}
                  value={info?.variantId ?? ""}
                  onChange={(e) =>
                    setVariantSelections((prev) => ({ ...prev, [p.id]: e.target.value }))
                  }
                  className="w-full h-9 rounded-lg px-2.5 text-xs bg-[#FFF8EF] border border-[#D8C3AE] text-[#362720]"
                >
                  {activeVariants.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} ({formatVnd(v.effectivePrice)})
                    </option>
                  ))}
                </select>
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}
