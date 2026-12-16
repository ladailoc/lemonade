import React from "react";
import {
  fetchBlogPosts,
  fetchCategories,
  fetchProducts,
  fetchReviewHighlights,
} from "@/lib/api-client";
import type {
  BlogPostSummary,
  CategoryItem,
  ProductSummary,
  ReviewHighlightItem,
} from "@/types/api";
import { HeroSection } from "@/components/home/HeroSection";
import { PhilosophyStrip } from "@/components/home/PhilosophyStrip";
import { CategoriesBento } from "@/components/home/CategoriesBento";
import { BestSellersSection } from "@/components/home/BestSellersSection";
import { SignatureGlowSpotlight } from "@/components/home/SignatureGlowSpotlight";
import { NewArrivalsStagger } from "@/components/home/NewArrivalsStagger";
import { ShadeStorySection } from "@/components/home/ShadeStorySection";
import { EverydayRoutineSection } from "@/components/home/EverydayRoutineSection";
import { CommunityVoicesSection } from "@/components/home/CommunityVoicesSection";
import { BeautyJournalSection } from "@/components/home/BeautyJournalSection";
import { AssuranceSplitSection } from "@/components/home/AssuranceSplitSection";
import { NewsletterSection } from "@/components/home/NewsletterSection";

export const dynamic = "force-dynamic";

async function loadHomeData() {
  const [catRes, featuredRes, newRes, catalogRes, blogRes, reviewRes] = await Promise.allSettled([
    fetchCategories(),
    fetchProducts({ featured: true, pageSize: 4, sort: "featured" }),
    fetchProducts({ isNew: true, pageSize: 4, sort: "newest" }),
    fetchProducts({ pageSize: 12, sort: "featured" }),
    fetchBlogPosts(1, 3),
    fetchReviewHighlights(),
  ]);

  const categories: CategoryItem[] =
    catRes.status === "fulfilled" ? catRes.value.items : [];
  const categoriesError =
    catRes.status === "rejected"
      ? "Chưa thể tải danh mục sản phẩm từ máy chủ. Vui lòng thử lại sau."
      : null;

  const featuredProducts: ProductSummary[] =
    featuredRes.status === "fulfilled" ? featuredRes.value.items : [];
  const featuredError =
    featuredRes.status === "rejected"
      ? "Chưa thể tải sản phẩm nổi bật từ máy chủ. Nếu máy chủ vừa khởi động lại, vui lòng tải lại trang."
      : null;

  const newProducts: ProductSummary[] =
    newRes.status === "fulfilled" ? newRes.value.items : [];
  const newError =
    newRes.status === "rejected"
      ? "Chưa thể tải danh sách hàng mới về lúc này."
      : null;

  const shadeProducts: ProductSummary[] =
    catalogRes.status === "fulfilled"
      ? catalogRes.value.items
      : featuredProducts.length > 0
        ? featuredProducts
        : newProducts;

  const blogPosts: BlogPostSummary[] =
    blogRes.status === "fulfilled" ? blogRes.value.items : [];
  const blogError =
    blogRes.status === "rejected"
      ? "Chưa thể tải bài viết blog từ máy chủ lúc này."
      : null;

  const reviewHighlights: ReviewHighlightItem[] =
    reviewRes.status === "fulfilled" ? reviewRes.value.items : [];

  return {
    categories,
    categoriesError,
    featuredProducts,
    featuredError,
    newProducts,
    newError,
    shadeProducts,
    blogPosts,
    blogError,
    reviewHighlights,
  };
}

export default async function HomePage() {
  const {
    categories,
    categoriesError,
    featuredProducts,
    featuredError,
    newProducts,
    newError,
    shadeProducts,
    blogPosts,
    blogError,
    reviewHighlights,
  } = await loadHomeData();

  return (
    <>
      {/* Sec 01 (AnnouncementBar) & Sec 02 (Header) are rendered in RootLayout */}
      {/* Sec 03: Asymmetric Editorial Hero */}
      <HeroSection />
      {/* Sec 04: Brand Philosophy Strip */}
      <PhilosophyStrip />
      {/* Sec 05: 3 Core Categories Bento */}
      <CategoriesBento categories={categories} error={categoriesError} />
      {/* Sec 06: Best Sellers Showcase */}
      <BestSellersSection products={featuredProducts} error={featuredError} />
      {/* Sec 07: PEAK — Signature Glow Spotlight */}
      <SignatureGlowSpotlight />
      {/* Sec 08: New Arrivals Stagger */}
      <NewArrivalsStagger products={newProducts} error={newError} />
      {/* Sec 09: Shade & Texture Interactive Story */}
      <ShadeStorySection categories={categories} products={shadeProducts} />
      {/* Sec 10: Everyday Routine (3 Steps) */}
      <EverydayRoutineSection categories={categories} />
      {/* Sec 11: Community Voices & Academic Transparency */}
      <CommunityVoicesSection highlights={reviewHighlights} />
      {/* Sec 12: Beauty Journal Preview */}
      <BeautyJournalSection posts={blogPosts} error={blogError} />
      {/* Sec 13: Brand Story & Storefront Assurance Split */}
      <AssuranceSplitSection />
      {/* Sec 14: Newsletter Subscription */}
      <NewsletterSection />
      {/* Sec 15 (Centralized Nhóm 4 Footer) is rendered in RootLayout */}
    </>
  );
}
