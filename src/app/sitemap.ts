import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(
    /\/+$/,
    ""
  );
  const now = new Date();

  const staticRoutes = [
    "",
    "/about",
    "/products",
    "/products/category/son-moi",
    "/products/category/trang-diem-mat",
    "/products/category/trang-diem-mat-eye",
    "/products/category/chong-nang-duong-da",
    "/products/category/tay-trang-lam-sach",
    "/products/category/dung-cu-trang-diem",
    "/promotions",
    "/blog",
    "/contact",
    "/policies/shipping",
    "/policies/payment",
    "/policies/return",
    "/policies/privacy",
  ];

  return staticRoutes.map((route) => ({
    url: `${siteUrl}${route}`,
    lastModified: now,
    changeFrequency: route === "" || route === "/products" ? "daily" : "weekly",
    priority: route === "" ? 1 : route === "/products" ? 0.9 : 0.7,
  }));
}
