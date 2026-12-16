"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowRight,
  ChevronDown,
  Heart,
  LogOut,
  MapPin,
  Menu,
  Package,
  Search,
  ShieldCheck,
  ShoppingBag,
  User as UserIcon,
  X,
} from "lucide-react";
import { useCart } from "@/store/cart-store";
import { useWishlist } from "@/store/wishlist-context";
import { useAuth } from "@/components/auth/AuthProvider";
import type { CategoryItem } from "@/types/api";
import { NotificationBell } from "./NotificationBell";
import { MobileNavDrawer } from "./MobileNavDrawer";

function formatBadgeCount(count: number): string {
  return count > 99 ? "99+" : String(count);
}

export function Header({ categories = [] }: { categories?: CategoryItem[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const { totalQuantity, openDrawer } = useCart();
  const { count: wishlistCount } = useWishlist();
  const { user, isLoading, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [categoryMenuOpen, setCategoryMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const menuBtnRef = useRef<HTMLButtonElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const categoryMenuRef = useRef<HTMLDivElement | null>(null);
  const accountMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus();
    }
  }, [searchOpen]);

  useEffect(() => {
    setAccountMenuOpen(false);
    setCategoryMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!accountMenuOpen && !categoryMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        accountMenuOpen &&
        accountMenuRef.current &&
        !accountMenuRef.current.contains(target)
      ) {
        setAccountMenuOpen(false);
      }
      if (
        categoryMenuOpen &&
        categoryMenuRef.current &&
        !categoryMenuRef.current.contains(target)
      ) {
        setCategoryMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAccountMenuOpen(false);
        setCategoryMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [accountMenuOpen, categoryMenuOpen]);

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

  const shortName = user?.fullName
    ? user.fullName.trim().split(/\s+/).slice(-1)[0] || user.fullName
    : "Tài khoản";

  return (
    <>
      <header
        id="sec-header"
        className="sticky top-0 z-40 w-full bg-[#FFF8EF]/95 backdrop-blur-md border-b border-[#E8D9C8] text-[#362720]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 h-[72px] flex items-center justify-between gap-2 sm:gap-3">
          {/* Mobile menu trigger */}
          <div className="flex items-center gap-1 lg:hidden">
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
          <nav aria-label="Điều hướng chính" className="hidden lg:flex items-center gap-6">
            <Link
              href="/about"
              className="min-h-[44px] inline-flex items-center text-sm font-medium text-[#362720] hover:text-[#9A5138] transition-colors whitespace-nowrap"
            >
              Giới thiệu
            </Link>

            {/* Dynamic Products Category Dropdown */}
            <div ref={categoryMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setCategoryMenuOpen((prev) => !prev)}
                aria-expanded={categoryMenuOpen}
                aria-haspopup="menu"
                className="min-h-[44px] inline-flex items-center gap-1 text-sm font-medium text-[#362720] hover:text-[#9A5138] transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>Sản phẩm</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${
                    categoryMenuOpen ? "rotate-180" : ""
                  }`}
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </button>

              {categoryMenuOpen ? (
                <div
                  role="menu"
                  aria-label="Danh mục sản phẩm"
                  className="absolute left-0 mt-2 w-[min(92vw,420px)] rounded-xl bg-[#FFF8EF] border border-[#E8D9C8] shadow-[0_8px_24px_rgba(54,39,32,0.12)] p-3 z-50"
                >
                  <div className="pb-2 mb-2 border-b border-[#E8D9C8] flex items-center justify-between gap-2">
                    <Link
                      href="/products"
                      role="menuitem"
                      onClick={() => setCategoryMenuOpen(false)}
                      className="min-h-[44px] px-3 flex-1 rounded-lg bg-[#FAF1E4] hover:bg-[#F5D78E] text-sm font-semibold text-[#362720] flex items-center justify-between transition-colors"
                    >
                      <span>Tất cả sản phẩm</span>
                      <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                    </Link>
                  </div>

                  {categories.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                      {categories.map((cat) => (
                        <Link
                          key={cat.id}
                          href={`/products/category/${cat.slug}`}
                          role="menuitem"
                          onClick={() => setCategoryMenuOpen(false)}
                          className="min-h-[44px] px-3 py-2 rounded-lg hover:bg-[#FAF1E4] flex items-center justify-between gap-2 text-sm font-medium text-[#362720] transition-colors"
                        >
                          <span className="truncate">{cat.name}</span>
                          <span className="text-xs font-semibold text-[#9A5138] tabular-nums shrink-0">
                            {cat.activeProductCount}
                          </span>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <p className="px-3 py-2 text-xs text-[#5F4B41]">
                      Đang cập nhật danh mục sản phẩm.
                    </p>
                  )}

                  <div className="pt-2 mt-2 border-t border-[#E8D9C8]">
                    <Link
                      href="/promotions"
                      role="menuitem"
                      onClick={() => setCategoryMenuOpen(false)}
                      className="min-h-[44px] px-3 rounded-lg hover:bg-[#FAF1E4] text-xs font-semibold text-[#9A5138] flex items-center justify-between transition-colors"
                    >
                      <span>Trung tâm ưu đãi &amp; Voucher</span>
                      <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              ) : null}
            </div>

            <Link
              href="/promotions"
              className="min-h-[44px] inline-flex items-center text-sm font-medium text-[#362720] hover:text-[#9A5138] transition-colors whitespace-nowrap"
            >
              Ưu đãi
            </Link>
            <Link
              href="/blog"
              className="min-h-[44px] inline-flex items-center text-sm font-medium text-[#362720] hover:text-[#9A5138] transition-colors whitespace-nowrap"
            >
              Blog
            </Link>
            <Link
              href="/track-order"
              className="min-h-[44px] inline-flex items-center text-sm font-medium text-[#362720] hover:text-[#9A5138] transition-colors whitespace-nowrap"
            >
              Tra cứu đơn
            </Link>
            <Link
              href="/contact"
              className="min-h-[44px] inline-flex items-center text-sm font-medium text-[#362720] hover:text-[#9A5138] transition-colors whitespace-nowrap"
            >
              Liên hệ
            </Link>
          </nav>

          {/* Utility Icons */}
          <div className="flex items-center gap-1 sm:gap-1.5">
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

            <Link
              href="/account/wishlist"
              aria-label={`Danh sách yêu thích, đang có ${wishlistCount} sản phẩm`}
              className="relative min-w-[44px] h-11 px-2 rounded-lg flex items-center justify-center gap-1 hover:bg-[#FAF1E4] transition-colors"
            >
              <Heart className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
              {wishlistCount > 0 ? (
                <span
                  aria-live="polite"
                  className="inline-flex items-center justify-center min-w-[20px] h-[20px] px-1 rounded-full bg-[#F5D78E] text-[#362720] text-[11px] font-bold tabular-nums border border-[#362720]/20"
                >
                  {formatBadgeCount(wishlistCount)}
                </span>
              ) : null}
            </Link>

            <NotificationBell />

            {isLoading ? (
              <div
                aria-hidden="true"
                className="w-11 sm:w-24 h-11 rounded-lg bg-[#FAF1E4] animate-pulse"
              />
            ) : user ? (
              <div ref={accountMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((prev) => !prev)}
                  aria-expanded={accountMenuOpen}
                  aria-haspopup="menu"
                  aria-label="Menu tài khoản"
                  className="min-w-[44px] h-11 px-2.5 sm:px-3 rounded-lg bg-[#FAF1E4] border border-[#E8D9C8] hover:bg-[#F5D78E] text-[#362720] text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <UserIcon className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span className="hidden sm:inline max-w-[110px] truncate">{shortName}</span>
                  <ChevronDown
                    className={`hidden sm:inline w-3.5 h-3.5 shrink-0 transition-transform ${
                      accountMenuOpen ? "rotate-180" : ""
                    }`}
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </button>

                {accountMenuOpen ? (
                  <div
                    role="menu"
                    aria-label="Tùy chọn tài khoản"
                    className="absolute right-0 mt-2 w-64 max-w-[calc(100vw-24px)] rounded-xl bg-[#FFF8EF] border border-[#E8D9C8] shadow-[0_8px_24px_rgba(54,39,32,0.12)] py-2 z-50"
                  >
                    <div className="px-4 py-2.5 border-b border-[#E8D9C8]">
                      <p className="text-sm font-semibold text-[#362720] truncate">
                        {user.fullName}
                      </p>
                      <p className="text-xs text-[#5F4B41] truncate">{user.email}</p>
                    </div>
                    <div className="py-1">
                      <Link
                        href="/account"
                        role="menuitem"
                        onClick={() => setAccountMenuOpen(false)}
                        className="min-h-[44px] px-4 flex items-center gap-2.5 text-sm font-medium text-[#362720] hover:bg-[#FAF1E4]"
                      >
                        <UserIcon className="w-4 h-4 text-[#9A5138]" strokeWidth={1.75} aria-hidden="true" />
                        <span>Hồ sơ tài khoản</span>
                      </Link>
                      <Link
                        href="/account/orders"
                        role="menuitem"
                        onClick={() => setAccountMenuOpen(false)}
                        className="min-h-[44px] px-4 flex items-center gap-2.5 text-sm font-medium text-[#362720] hover:bg-[#FAF1E4]"
                      >
                        <Package className="w-4 h-4 text-[#9A5138]" strokeWidth={1.75} aria-hidden="true" />
                        <span>Đơn hàng của tôi</span>
                      </Link>
                      <Link
                        href="/account/addresses"
                        role="menuitem"
                        onClick={() => setAccountMenuOpen(false)}
                        className="min-h-[44px] px-4 flex items-center gap-2.5 text-sm font-medium text-[#362720] hover:bg-[#FAF1E4]"
                      >
                        <MapPin className="w-4 h-4 text-[#9A5138]" strokeWidth={1.75} aria-hidden="true" />
                        <span>Sổ địa chỉ</span>
                      </Link>
                      <Link
                        href="/account/wishlist"
                        role="menuitem"
                        onClick={() => setAccountMenuOpen(false)}
                        className="min-h-[44px] px-4 flex items-center justify-between gap-2.5 text-sm font-medium text-[#362720] hover:bg-[#FAF1E4]"
                      >
                        <span className="flex items-center gap-2.5">
                          <Heart className="w-4 h-4 text-[#9A5138]" strokeWidth={1.75} aria-hidden="true" />
                          <span>Sản phẩm yêu thích</span>
                        </span>
                        {wishlistCount > 0 ? (
                          <span className="rounded-full bg-[#F5D78E] text-[#362720] px-2 py-0.5 text-[11px] font-bold tabular-nums">
                            {formatBadgeCount(wishlistCount)}
                          </span>
                        ) : null}
                      </Link>
                      {user.role === "ADMIN" ? (
                        <Link
                          href="/admin"
                          role="menuitem"
                          onClick={() => setAccountMenuOpen(false)}
                          className="min-h-[44px] px-4 flex items-center gap-2.5 text-sm font-semibold text-[#9A5138] hover:bg-[#FAF1E4]"
                        >
                          <ShieldCheck className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                          <span>Quản trị (Admin)</span>
                        </Link>
                      ) : null}
                    </div>
                    <div className="pt-1 border-t border-[#E8D9C8]">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={async () => {
                          setAccountMenuOpen(false);
                          await logout();
                          router.refresh();
                        }}
                        className="w-full min-h-[44px] px-4 flex items-center gap-2.5 text-sm font-semibold text-[#A62B2B] hover:bg-[#FCECEC] cursor-pointer text-left"
                      >
                        <LogOut className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                        <span>Đăng xuất</span>
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            ) : (
              <Link
                href="/login"
                aria-label="Đăng nhập"
                className="min-w-[44px] h-11 px-2 sm:px-3 rounded-lg flex items-center justify-center gap-1.5 hover:bg-[#FAF1E4] text-sm font-medium text-[#362720] transition-colors whitespace-nowrap"
              >
                <UserIcon className="w-5 h-5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span className="hidden sm:inline">Đăng nhập</span>
              </Link>
            )}

            <button
              type="button"
              onClick={openDrawer}
              aria-label={`Mở giỏ hàng, đang có ${totalQuantity} sản phẩm`}
              className="relative min-w-[44px] h-11 px-2 sm:px-2.5 rounded-lg flex items-center justify-center gap-1.5 hover:bg-[#FAF1E4] transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
              <span
                aria-live="polite"
                className="inline-flex items-center justify-center min-w-[22px] h-[22px] px-1.5 rounded-full bg-[#F5D78E] text-[#362720] text-xs font-bold tabular-nums border border-[#362720]/20"
              >
                {formatBadgeCount(totalQuantity)}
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
