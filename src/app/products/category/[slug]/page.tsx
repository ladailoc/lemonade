import React, { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { fetchCategories, fetchProducts } from "@/lib/api-client";
import { CatalogExplorer } from "@/components/products/CatalogExplorer";

export const dynamic = "force-dynamic";

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function pickParam(val: string | string[] | undefined): string | undefined {
  return typeof val === "string" ? val : Array.isArray(val) ? val[0] : undefined;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const cats = await fetchCategories().catch(() => ({ items: [] }));
  const matched = cats.items.find((c) => c.slug === slug);
  return {
    title: matched ? matched.name : "Danh mục sản phẩm",
    description: matched?.description || "Danh mục sản phẩm chính hãng tại LEMONADE.",
  };
}

export default async function CategoryPage({ params, searchParams }: CategoryPageProps) {
  const { slug } = await params;
  const sp = await searchParams;
  const q = pickParam(sp.q);
  const minPrice = pickParam(sp.minPrice);
  const maxPrice = pickParam(sp.maxPrice);
  const inStock = pickParam(sp.inStock) === "true";
  const sort = (pickParam(sp.sort) as "featured" | "newest" | "price_asc" | "price_desc") || "featured";
  const page = Math.max(1, Number(pickParam(sp.page) || "1") || 1);

  const [catRes, prodRes] = await Promise.allSettled([
    fetchCategories(),
    fetchProducts({
      category: slug,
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
  if (catRes.status === "fulfilled" && !categories.some((c) => c.slug === slug)) {
    notFound();
  }

  const initialData = prodRes.status === "fulfilled" ? prodRes.value : null;
  const initialError =
    prodRes.status === "rejected"
      ? "Chưa thể tải sản phẩm theo danh mục lúc này. Vui lòng thử lại."
      : null;

  return (
    <Suspense fallback={<div className="max-w-7xl mx-auto p-10">Đang tải danh mục...</div>}>
      <CatalogExplorer
        categories={categories}
        lockedCategorySlug={slug}
        initialData={initialData}
        initialError={initialError}
      />
    </Suspense>
  );
}
