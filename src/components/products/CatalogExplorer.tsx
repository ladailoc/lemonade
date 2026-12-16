"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Search, SlidersHorizontal, Sparkles, X } from "lucide-react";
import type { CategoryItem, ProductListResponse } from "@/types/api";
import { ApiError, fetchProducts } from "@/lib/api-client";
import { validatePriceRange } from "@/lib/validators";
import { ProductCard, ProductCardSkeleton } from "@/components/products/ProductCard";
import { ColdStartNotice, StatusBanner } from "@/components/ui/StatusBanner";

interface CatalogExplorerProps {
  categories: CategoryItem[];
  lockedCategorySlug?: string;
  isSearchMode?: boolean;
  initialData?: ProductListResponse | null;
  initialError?: string | null;
}

const QUICK_PRICE_CHIPS = [
  { label: "Dưới 200.000đ", min: "", max: "200000" },
  { label: "200.000đ - 350.000đ", min: "200000", max: "350000" },
  { label: "Trên 350.000đ", min: "350000", max: "" },
];

export function CatalogExplorer({
  categories,
  lockedCategorySlug,
  isSearchMode = false,
  initialData = null,
  initialError = null,
}: CatalogExplorerProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const urlQ = searchParams.get("q") || "";
  const urlCategory = lockedCategorySlug || searchParams.get("category") || "";
  const urlMinPrice = searchParams.get("minPrice") || "";
  const urlMaxPrice = searchParams.get("maxPrice") || "";
  const urlInStock = searchParams.get("inStock") === "true";
  const urlSort = (searchParams.get("sort") as "featured" | "newest" | "price_asc" | "price_desc") || "featured";
  const urlPage = Math.max(1, Number(searchParams.get("page") || "1") || 1);

  const [data, setData] = useState<ProductListResponse | null>(initialData);
  const [loading, setLoading] = useState(!initialData && !initialError);
  const [isSlow, setIsSlow] = useState(false);
  const [error, setError] = useState<string | null>(initialError);

  // Local filter inputs
  const [searchInput, setSearchInput] = useState(urlQ);
  const [selectedCategory, setSelectedCategory] = useState(urlCategory);
  const [minPrice, setMinPrice] = useState(urlMinPrice);
  const [maxPrice, setMaxPrice] = useState(urlMaxPrice);
  const [inStockOnly, setInStockOnly] = useState(urlInStock);
  const [priceError, setPriceError] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const filterBtnRef = useRef<HTMLButtonElement | null>(null);
  const isFirstRender = useRef(true);

  useEffect(() => {
    setSearchInput(urlQ);
    setSelectedCategory(urlCategory);
    setMinPrice(urlMinPrice);
    setMaxPrice(urlMaxPrice);
    setInStockOnly(urlInStock);
  }, [urlQ, urlCategory, urlMinPrice, urlMaxPrice, urlInStock]);

  const loadProducts = useCallback(async () => {
    const validationErr = validatePriceRange(urlMinPrice, urlMaxPrice);
    if (validationErr) {
      setPriceError(validationErr);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    setIsSlow(false);

    try {
      const res = await fetchProducts(
        {
          category: urlCategory || undefined,
          q: urlQ || undefined,
          minPrice: urlMinPrice ? Number(urlMinPrice) : undefined,
          maxPrice: urlMaxPrice ? Number(urlMaxPrice) : undefined,
          inStock: urlInStock || undefined,
          sort: urlSort,
          page: urlPage,
          pageSize: 12,
        },
        () => setIsSlow(true)
      );
      setData(res);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Không thể tải danh sách sản phẩm lúc này."
      );
    } finally {
      setLoading(false);
      setIsSlow(false);
    }
  }, [urlCategory, urlQ, urlMinPrice, urlMaxPrice, urlInStock, urlSort, urlPage]);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      if (initialData || initialError) {
        return;
      }
    }
    loadProducts();
  }, [loadProducts, initialData, initialError]);

  const pushQuery = (overrides: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(overrides)) {
      if (!v) {
        next.delete(k);
      } else {
        next.set(k, v);
      }
    }
    const qs = next.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  };

  const applyFilters = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const err = validatePriceRange(minPrice, maxPrice);
    if (err) {
      setPriceError(err);
      return;
    }
    setPriceError(null);
    setDrawerOpen(false);
    pushQuery({
      category: lockedCategorySlug ? null : selectedCategory || null,
      minPrice: minPrice.trim() || null,
      maxPrice: maxPrice.trim() || null,
      inStock: inStockOnly ? "true" : null,
      q: searchInput.trim() || null,
      page: "1",
    });
  };

  const resetFilters = () => {
    setMinPrice("");
    setMaxPrice("");
    setInStockOnly(false);
    setPriceError(null);
    if (!lockedCategorySlug) {
      setSelectedCategory("");
    }
    if (!isSearchMode) {
      setSearchInput("");
    }
    setDrawerOpen(false);
    pushQuery({
      category: null,
      minPrice: null,
      maxPrice: null,
      inStock: null,
      q: isSearchMode ? urlQ || null : null,
      sort: null,
      page: null,
    });
  };

  const activeCategoryObj = categories.find((c) => c.slug === urlCategory);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (!lockedCategorySlug && urlCategory) count += 1;
    if (urlMinPrice || urlMaxPrice) count += 1;
    if (urlInStock) count += 1;
    return count;
  }, [lockedCategorySlug, urlCategory, urlMinPrice, urlMaxPrice, urlInStock]);

  useEffect(() => {
    if (!drawerOpen) return;
    const prev = document.body.style.overflow;
    const triggerEl = filterBtnRef.current;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
      triggerEl?.focus();
    };
  }, [drawerOpen]);

  const renderFilterForm = (variant: "sidebar" | "drawer") => {
    const isSidebar = variant === "sidebar";
    const minPriceId = isSidebar ? "filter-min-price" : "drawer-filter-min-price";
    const maxPriceId = isSidebar ? "filter-max-price" : "drawer-filter-max-price";
    const radioName = isSidebar ? "category-filter" : "drawer-category-filter";

    return (
      <form
        onSubmit={applyFilters}
        className={isSidebar ? "space-y-4" : "flex flex-col min-h-0 flex-1"}
      >
        <div
          className={
            isSidebar
              ? "space-y-4"
              : "flex-1 min-h-0 overflow-y-auto p-5 space-y-5"
          }
        >
          {!lockedCategorySlug ? (
            <div>
              <h3
                className={`font-sans text-sm font-semibold text-[#362720] ${
                  isSidebar ? "mb-2" : "mb-3"
                }`}
              >
                Danh mục sản phẩm
              </h3>
              <div className={isSidebar ? "space-y-0.5" : "space-y-2"}>
                <label
                  className={`flex items-center gap-2.5 text-sm cursor-pointer ${
                    isSidebar ? "min-h-[30px]" : "min-h-[36px]"
                  }`}
                >
                  <input
                    type="radio"
                    name={radioName}
                    checked={selectedCategory === ""}
                    onChange={() => setSelectedCategory("")}
                    className="accent-[#362720] w-4 h-4 shrink-0"
                  />
                  <span>Tất cả danh mục</span>
                </label>
                {categories.map((cat) => (
                  <label
                    key={cat.id}
                    className={`flex items-center justify-between gap-2 text-sm cursor-pointer ${
                      isSidebar ? "min-h-[30px]" : "min-h-[36px]"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <input
                        type="radio"
                        name={radioName}
                        checked={selectedCategory === cat.slug}
                        onChange={() => setSelectedCategory(cat.slug)}
                        className="accent-[#362720] w-4 h-4 shrink-0"
                      />
                      <span>{cat.name}</span>
                    </span>
                    <span className="text-xs text-[#5F4B41] tabular-nums shrink-0">
                      ({cat.activeProductCount})
                    </span>
                  </label>
                ))}
              </div>
            </div>
          ) : null}

          <div className={`${isSidebar ? "pt-3" : "pt-4"} border-t border-[#E8D9C8]`}>
            <h3
              className={`font-sans text-sm font-semibold text-[#362720] ${
                isSidebar ? "mb-2" : "mb-3"
              }`}
            >
              Khoảng giá (VNĐ)
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor={minPriceId} className="text-xs text-[#5F4B41] block mb-1">
                  Từ
                </label>
                <input
                  id={minPriceId}
                  type="number"
                  min={0}
                  step={1000}
                  value={minPrice}
                  onChange={(e) => {
                    setMinPrice(e.target.value);
                    if (priceError) setPriceError(null);
                  }}
                  placeholder="0"
                  className={`w-full rounded-lg bg-[#FFFFFF] border border-[#D8C3AE] px-2.5 text-sm tabular-nums ${
                    isSidebar ? "h-9" : "h-10"
                  }`}
                />
              </div>
              <div>
                <label htmlFor={maxPriceId} className="text-xs text-[#5F4B41] block mb-1">
                  Đến
                </label>
                <input
                  id={maxPriceId}
                  type="number"
                  min={0}
                  step={1000}
                  value={maxPrice}
                  onChange={(e) => {
                    setMaxPrice(e.target.value);
                    if (priceError) setPriceError(null);
                  }}
                  placeholder="500000"
                  className={`w-full rounded-lg bg-[#FFFFFF] border border-[#D8C3AE] px-2.5 text-sm tabular-nums ${
                    isSidebar ? "h-9" : "h-10"
                  }`}
                />
              </div>
            </div>

            <div className={`${isSidebar ? "mt-2" : "mt-3"} flex flex-wrap gap-1.5`}>
              {QUICK_PRICE_CHIPS.map((chip) => {
                const active = minPrice === chip.min && maxPrice === chip.max;
                return (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => {
                      setMinPrice(chip.min);
                      setMaxPrice(chip.max);
                      setPriceError(null);
                    }}
                    className={`${
                      isSidebar
                        ? "px-2 py-1 text-[11.5px] leading-tight"
                        : "px-2.5 py-1.5 text-xs"
                    } rounded-full font-medium border cursor-pointer transition-colors ${
                      active
                        ? "bg-[#F5D78E] border-[#C98064] text-[#362720] font-semibold"
                        : "bg-[#FFFFFF] border-[#E8D9C8] text-[#5F4B41] hover:border-[#362720]"
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>

            {priceError ? (
              <p role="alert" className="mt-2 text-xs text-[#A62B2B] font-medium">
                {priceError}
              </p>
            ) : null}
          </div>

          <div className={`${isSidebar ? "pt-3" : "pt-4"} border-t border-[#E8D9C8]`}>
            <label
              className={`flex items-center gap-2.5 text-sm font-medium cursor-pointer ${
                isSidebar ? "min-h-[32px]" : "min-h-[40px]"
              }`}
            >
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="accent-[#362720] w-4 h-4 rounded shrink-0"
              />
              <span>Chỉ hiện sản phẩm còn hàng</span>
            </label>
          </div>
        </div>

        <div
          className={`shrink-0 grid grid-cols-2 gap-2.5 border-t border-[#E8D9C8] ${
            isSidebar ? "pt-3 mt-3 bg-[#FAF1E4]" : "p-4 bg-[#FFF8EF]"
          }`}
        >
          <button
            type="button"
            onClick={resetFilters}
            className={`${
              isSidebar ? "min-h-[40px]" : "min-h-[44px]"
            } rounded-lg border border-[#362720] text-[#362720] hover:bg-[#FAF1E4] text-sm font-semibold cursor-pointer`}
          >
            Xóa bộ lọc
          </button>
          <button
            type="submit"
            className={`${
              isSidebar ? "min-h-[40px]" : "min-h-[44px]"
            } rounded-lg bg-[#362720] text-[#FFF8EF] hover:bg-[#4A362C] text-sm font-semibold cursor-pointer`}
          >
            Áp dụng
          </button>
        </div>
      </form>
    );
  };

  return (
    <div className="bg-[#FFF8EF] text-[#362720] py-6 sm:py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
        {/* Breadcrumb & Header */}
        <nav aria-label="Breadcrumb" className="text-xs sm:text-sm text-[#5F4B41] mb-3">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <Link href="/" className="hover:text-[#9A5138]">
                Trang chủ
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link href="/products" className="hover:text-[#9A5138]">
                Sản phẩm
              </Link>
            </li>
            {activeCategoryObj ? (
              <>
                <li aria-hidden="true">/</li>
                <li className="text-[#362720] font-semibold">{activeCategoryObj.name}</li>
              </>
            ) : null}
            {isSearchMode ? (
              <>
                <li aria-hidden="true">/</li>
                <li className="text-[#362720] font-semibold">Tìm kiếm</li>
              </>
            ) : null}
          </ol>
        </nav>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-[#E8D9C8]">
          <div>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-[#362720]">
              {isSearchMode
                ? urlQ
                  ? `Kết quả tìm kiếm: “${urlQ}”`
                  : "Tìm kiếm sản phẩm"
                : activeCategoryObj
                  ? activeCategoryObj.name
                  : "Tất cả sản phẩm"}
            </h1>
            {activeCategoryObj?.description ? (
              <p className="text-sm sm:text-base text-[#5F4B41] mt-2 max-w-[60ch]">
                {activeCategoryObj.description}
              </p>
            ) : null}
          </div>

          <p className="text-sm text-[#5F4B41] tabular-nums shrink-0">
            {data ? `Hiển thị ${data.items.length} / ${data.total} sản phẩm` : ""}
          </p>
        </div>

        {/* Search Input Bar (Search page or inline keyword filter) */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            pushQuery({ q: searchInput.trim() || null, page: "1" });
          }}
          className="mt-4 flex flex-col sm:flex-row gap-2.5"
        >
          <label htmlFor="catalog-search-input" className="sr-only">
            Tìm kiếm theo tên hoặc mã SKU
          </label>
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-[#5F4B41] absolute left-3.5 top-1/2 -translate-y-1/2"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <input
              id="catalog-search-input"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Tìm son kem, phấn nước, mascara hoặc mã SKU..."
              className="w-full h-11 rounded-lg bg-[#FFFFFF] border border-[#D8C3AE] pl-10 pr-4 text-sm text-[#362720] placeholder:text-[#7A655A]"
            />
          </div>
          <button
            type="submit"
            className="h-11 px-6 rounded-lg bg-[#362720] text-[#FFF8EF] hover:bg-[#4A362C] text-sm font-semibold whitespace-nowrap cursor-pointer"
          >
            Tìm kiếm
          </button>
        </form>

        {/* Main 2-Col Desktop Layout */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Desktop Sidebar (>=1024px) */}
          <aside className="hidden lg:block lg:col-span-3">
            <div className="rounded-xl bg-[#FAF1E4] border border-[#E8D9C8] p-4 sticky top-20">
              <h2 className="font-sans text-base font-semibold text-[#362720] mb-3 shrink-0">
                Bộ lọc sản phẩm
              </h2>
              {renderFilterForm("sidebar")}
            </div>
          </aside>

          {/* Catalog Content */}
          <div className="lg:col-span-9 min-w-0">
            {/* Mobile/Tablet Filter Trigger + Sort Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <button
                ref={filterBtnRef}
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="lg:hidden min-h-[44px] px-4 rounded-lg border border-[#362720] bg-[#FFFFFF] text-[#362720] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <SlidersHorizontal className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                <span>
                  Bộ lọc{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
                </span>
              </button>

              <div className="flex items-center gap-2 ml-auto">
                <label htmlFor="catalog-sort" className="text-sm text-[#5F4B41] whitespace-nowrap">
                  Sắp xếp:
                </label>
                <select
                  id="catalog-sort"
                  value={urlSort}
                  onChange={(e) => pushQuery({ sort: e.target.value, page: "1" })}
                  className="h-11 rounded-lg bg-[#FFFFFF] border border-[#D8C3AE] px-3 text-sm font-medium text-[#362720]"
                >
                  <option value="featured">Nổi bật nhất</option>
                  <option value="newest">Mới nhất</option>
                  <option value="price_asc">Giá: Thấp đến cao</option>
                  <option value="price_desc">Giá: Cao đến thấp</option>
                </select>
              </div>
            </div>

            <ColdStartNotice visible={isSlow} />

            {error ? (
              <StatusBanner tone="error" message={error} onRetry={loadProducts} />
            ) : loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {Array.from({ length: 6 }).map((_, i) => (
                  <ProductCardSkeleton key={i} />
                ))}
              </div>
            ) : !data || data.items.length === 0 ? (
              <div className="rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] p-10 text-center flex flex-col items-center">
                <div className="w-14 h-14 rounded-full bg-[#FAF1E4] border border-[#E8D9C8] flex items-center justify-center mb-4">
                  <Sparkles className="w-6 h-6 text-[#9A5138]" strokeWidth={1.5} aria-hidden="true" />
                </div>
                <h2 className="font-display text-2xl font-semibold text-[#362720]">
                  Không tìm thấy sản phẩm phù hợp
                </h2>
                <p className="text-sm text-[#5F4B41] mt-2 max-w-[44ch]">
                  Hãy thử điều chỉnh từ khóa tìm kiếm, khoảng giá hoặc xóa bộ lọc hiện tại để xem toàn bộ sản phẩm của LEMONADE.
                </p>
                <div className="mt-6 flex flex-wrap gap-3 justify-center">
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="min-h-[44px] px-5 rounded-lg bg-[#362720] text-[#FFF8EF] text-sm font-semibold cursor-pointer"
                  >
                    Xóa bộ lọc
                  </button>
                  <Link
                    href="/products"
                    className="min-h-[44px] px-5 rounded-lg border border-[#362720] text-[#362720] text-sm font-semibold inline-flex items-center"
                  >
                    Xem tất cả sản phẩm
                  </Link>
                </div>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                  {data.items.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>

                {/* Pagination */}
                {data.totalPages > 1 ? (
                  <nav
                    aria-label="Phân trang sản phẩm"
                    className="mt-10 flex items-center justify-center gap-2"
                  >
                    <button
                      type="button"
                      disabled={data.page <= 1}
                      onClick={() => pushQuery({ page: String(data.page - 1) })}
                      className="min-h-[44px] px-3.5 rounded-lg border border-[#D8C3AE] bg-[#FFFFFF] text-sm font-medium inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                      <span>Trước</span>
                    </button>

                    {Array.from({ length: data.totalPages }).map((_, idx) => {
                      const pageNum = idx + 1;
                      const current = pageNum === data.page;
                      return (
                        <button
                          key={pageNum}
                          type="button"
                          onClick={() => pushQuery({ page: String(pageNum) })}
                          aria-current={current ? "page" : undefined}
                          className={`min-w-[44px] min-h-[44px] rounded-lg text-sm font-semibold tabular-nums cursor-pointer ${
                            current
                              ? "bg-[#362720] text-[#FFF8EF]"
                              : "border border-[#D8C3AE] bg-[#FFFFFF] text-[#362720] hover:bg-[#FAF1E4]"
                          }`}
                        >
                          {pageNum}
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      disabled={data.page >= data.totalPages}
                      onClick={() => pushQuery({ page: String(data.page + 1) })}
                      className="min-h-[44px] px-3.5 rounded-lg border border-[#D8C3AE] bg-[#FFFFFF] text-sm font-medium inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                    >
                      <span>Sau</span>
                      <ChevronRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                    </button>
                  </nav>
                ) : null}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {drawerOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-[#362720]/45"
            aria-hidden="true"
            onClick={() => setDrawerOpen(false)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="filter-drawer-title"
            className="fixed inset-y-0 left-0 w-[min(88vw,360px)] bg-[#FFF8EF] text-[#362720] shadow-[0_16px_40px_rgba(54,39,32,0.16)] flex flex-col"
          >
            <div className="px-5 h-16 border-b border-[#E8D9C8] flex items-center justify-between shrink-0">
              <h2 id="filter-drawer-title" className="font-sans text-lg font-semibold">
                Bộ lọc sản phẩm
              </h2>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Đóng bộ lọc"
                className="w-11 h-11 rounded-lg flex items-center justify-center hover:bg-[#FAF1E4] cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 min-h-0 flex flex-col">{renderFilterForm("drawer")}</div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
