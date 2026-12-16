"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart, LogOut, Search, ShoppingBag, User as UserIcon, X } from "lucide-react";
import { useCart } from "@/store/cart-store";
import { useWishlist } from "@/store/wishlist-context";
import type { CategoryItem } from "@/types/api";
import { useUiOverlay } from "@/store/ui-overlay-context";
import { useAuth } from "@/components/auth/AuthProvider";

interface MobileNavDrawerProps {
  open: boolean;
  onClose: () => void;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
  categories?: CategoryItem[];
}

export function MobileNavDrawer({
  open,
  onClose,
  triggerRef,
  categories = [],
}: MobileNavDrawerProps) {
  const router = useRouter();
  const { totalQuantity } = useCart();
  const { count: wishlistCount } = useWishlist();
  const { setOverlayOpen } = useUiOverlay();
  const { user, logout } = useAuth();
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setOverlayOpen("mobile-nav-drawer", open);
    return () => setOverlayOpen("mobile-nav-drawer", false);
  }, [open, setOverlayOpen]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    const triggerEl = triggerRef.current;
    document.body.style.overflow = "hidden";
    closeBtnRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      triggerEl?.focus();
    };
  }, [open, onClose, triggerRef]);

  if (!open) return null;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchInputRef.current?.value.trim() || "";
    onClose();
    if (q) {
      router.push(`/search?q=${encodeURIComponent(q)}`);
    } else {
      router.push("/products");
    }
  };

  const navLinks: Array<{ href: string; label: string; count?: number }> = [
    { href: "/", label: "Trang chủ" },
    { href: "/about", label: "Giới thiệu" },
    { href: "/products", label: "Tất cả sản phẩm" },
    ...categories.map((cat) => ({
      href: `/products/category/${cat.slug}`,
      label: cat.name,
      count: cat.activeProductCount,
    })),
    { href: "/promotions", label: "Ưu đãi & Voucher" },
    { href: "/blog", label: "Blog làm đẹp" },
    { href: "/track-order", label: "Tra cứu đơn hàng" },
    { href: "/contact", label: "Liên hệ" },
  ];

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <div
        className="fixed inset-0 bg-[#362720]/45 backdrop-blur-[1px]"
        aria-hidden="true"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="mobile-nav-title"
        className="fixed inset-y-0 left-0 w-[min(86vw,340px)] bg-[#FFF8EF] text-[#362720] shadow-[0_16px_40px_rgba(54,39,32,0.16)] flex flex-col border-r border-[#E8D9C8]"
      >
        <div className="px-4 h-16 border-b border-[#E8D9C8] flex items-center justify-between">
          <span id="mobile-nav-title" className="font-display text-2xl font-bold tracking-tight">
            LEMONADE.
          </span>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Đóng menu điều hướng"
            className="w-11 h-11 rounded-lg flex items-center justify-center hover:bg-[#FAF1E4] cursor-pointer"
          >
            <X className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSearch} className="p-4 border-b border-[#E8D9C8]">
          <label htmlFor="mobile-nav-search" className="sr-only">
            Tìm kiếm sản phẩm
          </label>
          <div className="flex items-center gap-2">
            <input
              ref={searchInputRef}
              id="mobile-nav-search"
              type="search"
              placeholder="Tìm son kem, phấn nước..."
              className="flex-1 min-w-0 h-11 rounded-lg bg-[#FFFFFF] border border-[#D8C3AE] px-3 text-sm text-[#362720] placeholder:text-[#7A655A]"
            />
            <button
              type="submit"
              aria-label="Tìm kiếm"
              className="w-11 h-11 rounded-lg bg-[#362720] text-[#FFF8EF] flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Search className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        </form>

        <nav aria-label="Menu di động" className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
          {navLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={onClose}
              className="min-h-[48px] px-3 rounded-lg flex items-center justify-between gap-2 text-base font-medium text-[#362720] hover:bg-[#FAF1E4] transition-colors"
            >
              <span className="truncate">{item.label}</span>
              {typeof item.count === "number" ? (
                <span className="text-xs font-semibold text-[#9A5138] tabular-nums shrink-0">
                  {item.count}
                </span>
              ) : null}
            </Link>
          ))}

          <Link
            href="/account/wishlist"
            onClick={onClose}
            className="min-h-[48px] px-3 rounded-lg flex items-center justify-between gap-2 text-base font-medium text-[#362720] hover:bg-[#FAF1E4] transition-colors"
          >
            <span className="inline-flex items-center gap-2">
              <Heart className="w-4 h-4 text-[#9A5138]" strokeWidth={1.75} aria-hidden="true" />
              <span>Sản phẩm yêu thích</span>
            </span>
            <span className="rounded-full bg-[#F5D78E] text-[#362720] px-2 py-0.5 text-xs font-bold tabular-nums">
              {wishlistCount > 99 ? "99+" : wishlistCount}
            </span>
          </Link>
        </nav>

        <div className="p-4 border-t border-[#E8D9C8] bg-[#FAF1E4] space-y-3">
          {user ? (
            <div className="rounded-xl bg-[#FFFFFF] border border-[#E8D9C8] p-3 space-y-2.5">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-[#F5D78E] text-[#362720] flex items-center justify-center shrink-0">
                  <UserIcon className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#362720] truncate">
                    {user.fullName}
                  </p>
                  <p className="text-xs text-[#5F4B41] truncate">{user.email}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <Link
                  href="/account"
                  onClick={onClose}
                  className="min-h-[44px] px-3 rounded-lg border border-[#D8C3AE] text-xs font-semibold text-[#362720] hover:bg-[#FAF1E4] flex items-center justify-center"
                >
                  Hồ sơ
                </Link>
                <Link
                  href="/account/orders"
                  onClick={onClose}
                  className="min-h-[44px] px-3 rounded-lg border border-[#D8C3AE] text-xs font-semibold text-[#362720] hover:bg-[#FAF1E4] flex items-center justify-center"
                >
                  Đơn hàng
                </Link>
                <Link
                  href="/account/addresses"
                  onClick={onClose}
                  className="min-h-[44px] px-3 rounded-lg border border-[#D8C3AE] text-xs font-semibold text-[#362720] hover:bg-[#FAF1E4] flex items-center justify-center"
                >
                  Sổ địa chỉ
                </Link>
                <Link
                  href="/account/notifications"
                  onClick={onClose}
                  className="min-h-[44px] px-3 rounded-lg border border-[#D8C3AE] text-xs font-semibold text-[#362720] hover:bg-[#FAF1E4] flex items-center justify-center"
                >
                  Thông báo
                </Link>
                {user.role === "ADMIN" ? (
                  <Link
                    href="/admin"
                    onClick={onClose}
                    className="col-span-2 min-h-[44px] px-3 rounded-lg bg-[#F5D78E] border border-[#C98064] text-xs font-semibold text-[#362720] flex items-center justify-center"
                  >
                    Bảng điều khiển Admin
                  </Link>
                ) : null}
                <button
                  type="button"
                  onClick={async () => {
                    await logout();
                    onClose();
                    router.refresh();
                  }}
                  className="min-h-[44px] px-3 rounded-lg border border-[#A62B2B] text-xs font-semibold text-[#A62B2B] hover:bg-[#FCECEC] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                  <span>Đăng xuất</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <Link
                href="/login"
                onClick={onClose}
                className="min-h-[44px] px-3 rounded-lg border border-[#362720] bg-[#FFFFFF] text-[#362720] font-semibold text-sm flex items-center justify-center hover:bg-[#FFF8EF]"
              >
                Đăng nhập
              </Link>
              <Link
                href="/register"
                onClick={onClose}
                className="min-h-[44px] px-3 rounded-lg bg-[#F5D78E] border border-[#C98064] text-[#362720] font-semibold text-sm flex items-center justify-center hover:bg-[#EFC96E]"
              >
                Đăng ký
              </Link>
            </div>
          )}

          <Link
            href="/cart"
            onClick={onClose}
            className="w-full min-h-[44px] rounded-lg bg-[#362720] text-[#FFF8EF] font-semibold text-sm flex items-center justify-center gap-2"
          >
            <ShoppingBag className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Giỏ hàng ({totalQuantity})</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
