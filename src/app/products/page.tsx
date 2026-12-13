import React, { Suspense } from "react";
import type { Metadata } from "next";
import { fetchCategories, fetchProducts } from "@/lib/api-client";
import { CatalogExplorer } from "@/components/products/CatalogExplorer";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sản phẩm",
  description:
    "Khám phá bộ sưu tập son môi, phấn nước, trang điểm mặt và trang điểm mắt LEMONADE.",
};

interface ProductsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function pickParam(val: string | string[] | undefined): string | undefined {
  return typeof val === "string" ? val : Array.isArray(val) ? val[0] : undefined;
}

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const sp = await searchParams;
  const category = pickParam(sp.category);
  const q = pickParam(sp.q);
  const minPrice = pickParam(sp.minPrice);
  const maxPrice = pickParam(sp.maxPrice);
  const inStock = pickParam(sp.inStock) === "true";
  const sort = (pickParam(sp.sort) as "featured" | "newest" | "price_asc" | "price_desc") || "featured";
  const page = Math.max(1, Number(pickParam(sp.page) || "1") || 1);

  const [catRes, prodRes] = await Promise.allSettled([
    fetchCategories(),
    fetchProducts({
      category,
      q,
      minPrice: minPrice ? Number(minPrice) : undefined,
      maxPrice: maxPrice ? Number(maxPrice) : undefined,
      inStock: inStock || undefined,
      sort,
      page,
      pageSize: 12,
    }),
  ]);

  const categories = catRes.status === "fulfilled" ? catRes.value.items : [];
  const initialData = prodRes.status === "fulfilled" ? prodRes.value : null;
  const initialError =
    prodRes.status === "rejected"
      ? "Chưa thể tải danh sách sản phẩm từ máy chủ. Vui lòng thử lại."
      : null;

  return (
    <Suspense fallback={<div className="max-w-7xl mx-auto p-10">Đang tải sản phẩm...</div>}>
      <CatalogExplorer
        categories={categories}
        initialData={initialData}
        initialError={initialError}
      />
    </Suspense>
  );
}
