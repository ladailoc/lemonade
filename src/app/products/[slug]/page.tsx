import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ApiError, fetchProductBySlug } from "@/lib/api-client";
import { ProductDetailClient } from "@/components/products/ProductDetailClient";
import { StatusBanner } from "@/components/ui/StatusBanner";

export const dynamic = "force-dynamic";

interface ProductDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ProductDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  try {
    const data = await fetchProductBySlug(slug);
    return {
      title: data.product.name,
      description: data.product.shortDescription,
    };
  } catch {
    return {
      title: "Chi tiết sản phẩm",
    };
  }
}

export default async function ProductDetailPage({ params }: ProductDetailPageProps) {
  const { slug } = await params;

  try {
    const data = await fetchProductBySlug(slug);
    return <ProductDetailClient data={data} />;
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      notFound();
    }
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <StatusBanner
          tone="error"
          title="Không thể tải thông tin sản phẩm"
          message={
            err instanceof ApiError
              ? err.message
              : "Máy chủ có thể đang khởi động lại. Vui lòng tải lại trang sau vài giây."
          }
        />
      </div>
    );
  }
}
