"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Menu, Search, ShoppingBag, X } from "lucide-react";
import { useCart } from "@/store/cart-store";
import type { CategoryItem } from "@/types/api";
import { MobileNavDrawer } from "./MobileNavDrawer";

const DESKTOP_NAV = [
  { href: "/about", label: "Giới thiệu" },
  { href: "/products", label: "Sản phẩm" },
  { href: "/blog", label: "Blog" },
  { href: "/track-order", label: "Tra cứu đơn" },
  { href: "/contact", label: "Liên hệ" },
];

export function Header({ categories = [] }: { categories?: CategoryItem[] }) {
  const router = useRouter();
  const { totalQuantity, openDrawer } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const menuBtnRef = useRef<HTMLButtonElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus();
    }
  }, [searchOpen]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchTerm.trim();
    setSearchOpen(false);
    if (trimmed) {
      router.push(`/search?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/products");
    }
  };

  return (
    <>
      <header
        id="sec-header"
        className="sticky top-0 z-40 w-full bg-[#FFF8EF]/95 backdrop-blur-md border-b border-[#E8D9C8] text-[#362720]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 h-[72px] flex items-center justify-between gap-3">
          {/* Mobile menu trigger */}
          <div className="flex items-center gap-2 lg:hidden">
            <button
              ref={menuBtnRef}
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Mở menu điều hướng"
              aria-expanded={mobileOpen}
              className="w-11 h-11 rounded-lg flex items-center justify-center hover:bg-[#FAF1E4] transition-colors cursor-pointer"
            >
              <Menu className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>

          {/* Brand Wordmark */}
          <Link
            href="/"
            className="font-display text-2xl sm:text-[28px] font-bold tracking-tight text-[#362720] shrink-0"
          >
            LEMONADE.
          </Link>

          {/* Desktop Nav */}
          <nav aria-label="Điều hướng chính" className="hidden lg:flex items-center gap-7">
            {DESKTOP_NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="text-sm font-medium text-[#362720] hover:text-[#9A5138] transition-colors whitespace-nowrap py-2"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {/* Utility Icons */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label={searchOpen ? "Đóng tìm kiếm" : "Mở tìm kiếm"}
              aria-expanded={searchOpen}
              className="w-11 h-11 rounded-lg flex items-center justify-center hover:bg-[#FAF1E4] transition-colors cursor-pointer"
            >
              {searchOpen ? (
                <X className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Search className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={openDrawer}
              aria-label={`Mở giỏ hàng, đang có ${totalQuantity} sản phẩm`}
              className="relative min-w-[44px] h-11 px-2.5 rounded-lg flex items-center justify-center gap-1.5 hover:bg-[#FAF1E4] transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
              <span
                aria-live="polite"
                className="inline-flex items-center justify-center min-w-[22px] h-[22px] px-1.5 rounded-full bg-[#F5D78E] text-[#362720] text-xs font-bold tabular-nums border border-[#C98064]/40"
              >
                {totalQuantity}
              </span>
            </button>
          </div>
        </div>

        {/* Expandable Search Bar */}
        {searchOpen ? (
          <div className="border-t border-[#E8D9C8] bg-[#FAF1E4]">
            <form
              onSubmit={handleSearchSubmit}
              className="max-w-3xl mx-auto px-4 sm:px-6 py-3 flex items-center gap-2"
            >
              <label htmlFor="header-search-input" className="sr-only">
                Tìm kiếm mỹ phẩm LEMONADE
              </label>
              <input
                ref={searchInputRef}
                id="header-search-input"
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Tìm sản phẩm theo tên, mô tả hoặc mã SKU..."
                className="flex-1 min-w-0 h-11 rounded-lg bg-[#FFFFFF] border border-[#D8C3AE] px-3.5 text-sm text-[#362720] placeholder:text-[#7A655A]"
              />
              <button
                type="submit"
                className="h-11 px-5 rounded-lg bg-[#362720] text-[#FFF8EF] text-sm font-semibold whitespace-nowrap hover:bg-[#4A362C] transition-colors cursor-pointer"
              >
                Tìm kiếm
              </button>
            </form>
          </div>
        ) : null}
      </header>

      <MobileNavDrawer
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        triggerRef={menuBtnRef}
        categories={categories}
      />
    </>
  );
}
