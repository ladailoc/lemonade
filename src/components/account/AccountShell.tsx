"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Heart,
  LogOut,
  MapPin,
  Package,
  ShieldCheck,
  User as UserIcon,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useWishlist } from "@/store/wishlist-context";

interface AccountShellProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

export function AccountShell({ title, subtitle, children }: AccountShellProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isLoading, logout } = useAuth();
  const { count: wishlistCount } = useWishlist();

  useEffect(() => {
    if (!isLoading && user === null) {
      const target = pathname && pathname.startsWith("/account") ? pathname : "/account";
      router.replace(`/login?redirect=${encodeURIComponent(target)}`);
    }
  }, [isLoading, user, pathname, router]);

  if (isLoading || !user) {
    return (
      <div className="bg-[#FFF8EF] text-[#362720] py-10 sm:py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
          <div className="h-24 w-full rounded-2xl bg-[#F3E6D6] animate-pulse mb-6" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-3 h-72 rounded-2xl bg-[#F3E6D6] animate-pulse" />
            <div className="lg:col-span-9 h-96 rounded-2xl bg-[#F3E6D6] animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  const navItems = [
    {
      href: "/account",
      label: "Hồ sơ & Bảo mật",
      icon: UserIcon,
      isActive: pathname === "/account",
    },
    {
      href: "/account/orders",
      label: "Đơn hàng của tôi",
      icon: Package,
      isActive: pathname === "/account/orders" || pathname.startsWith("/account/orders/"),
    },
    {
      href: "/account/addresses",
      label: "Sổ địa chỉ",
      icon: MapPin,
      isActive: pathname === "/account/addresses",
    },
    {
      href: "/account/wishlist",
      label: "Sản phẩm yêu thích",
      icon: Heart,
      isActive: pathname === "/account/wishlist",
      badge: wishlistCount,
    },
    {
      href: "/account/notifications",
      label: "Thông báo",
      icon: Bell,
      isActive: pathname === "/account/notifications",
    },
  ];

  const handleLogout = async () => {
    await logout(false);
    router.push("/login");
    router.refresh();
  };

  return (
    <div className="bg-[#FFF8EF] text-[#362720] py-8 sm:py-12 min-h-[70vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
        {/* Editorial Peach & Butter Account Banner */}
        <div className="rounded-2xl bg-gradient-to-r from-[#F5B8A6]/45 via-[#FAF1E4] to-[#F5D78E]/45 border border-[#E8D9C8] p-5 sm:p-7 mb-6 sm:mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="min-w-0">
              <span className="inline-flex items-center rounded-full bg-[#F5D78E] text-[#362720] border border-[#C98064]/40 px-3 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em]">
                LEMONADE. MEMBER
              </span>
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#362720] mt-2">
                {title}
              </h1>
              {subtitle ? (
                <p className="text-sm text-[#5F4B41] mt-1">{subtitle}</p>
              ) : null}
            </div>

            <div className="rounded-xl bg-[#FFFFFF]/90 border border-[#E8D9C8] px-4 py-3 shrink-0 min-w-0">
              <p className="text-xs text-[#5F4B41]">Đang đăng nhập</p>
              <p className="text-sm font-semibold text-[#362720] truncate max-w-[240px]">
                {user.fullName}
              </p>
              <p className="text-xs text-[#5F4B41] truncate max-w-[240px]">
                {user.email}
              </p>
            </div>
          </div>
        </div>

        {/* Mobile Horizontal Tab Strip (<1024px) */}
        <nav
          aria-label="Điều hướng tài khoản (Di động)"
          className="flex lg:hidden items-center gap-2 overflow-x-auto pb-3 mb-5"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={item.isActive ? "page" : undefined}
                className={`min-h-[44px] px-4 rounded-full border text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors ${
                  item.isActive
                    ? "bg-[#F5D78E] border-[#C98064] text-[#362720]"
                    : "bg-[#FFFFFF] border-[#E8D9C8] text-[#362720] hover:bg-[#FAF1E4]"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>{item.label}</span>
                {typeof item.badge === "number" && item.badge > 0 ? (
                  <span className="rounded-full bg-[#362720] text-[#FFF8EF] px-2 py-0.5 text-[11px] font-bold tabular-nums">
                    {item.badge > 99 ? "99+" : item.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}
          {user.role === "ADMIN" ? (
            <Link
              href="/admin"
              className="min-h-[44px] px-4 rounded-full border border-[#C98064] bg-[#FFFFFF] text-[#9A5138] text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <ShieldCheck className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>Quản trị</span>
            </Link>
          ) : null}
          <button
            type="button"
            onClick={handleLogout}
            className="min-h-[44px] px-4 rounded-full border border-[#E8ACAC] bg-[#FCECEC] text-[#A62B2B] text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>Đăng xuất</span>
          </button>
        </nav>

        {/* Desktop Sidebar + Main Content */}
        <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-start">
          <aside className="hidden lg:block w-[260px] shrink-0">
            <nav
              aria-label="Điều hướng tài khoản"
              className="rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] p-3 space-y-1.5 shadow-[0_2px_8px_rgba(54,39,32,0.06)] sticky top-24"
            >
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={item.isActive ? "page" : undefined}
                    className={`min-h-[44px] px-3.5 rounded-xl flex items-center justify-between gap-2 text-sm transition-colors ${
                      item.isActive
                        ? "bg-[#F5D78E] text-[#362720] font-semibold border border-[#C98064]/50"
                        : "text-[#362720] font-medium hover:bg-[#FAF1E4]"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          item.isActive ? "text-[#362720]" : "text-[#9A5138]"
                        }`}
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {typeof item.badge === "number" && item.badge > 0 ? (
                      <span className="rounded-full bg-[#362720] text-[#FFF8EF] px-2 py-0.5 text-[11px] font-bold tabular-nums shrink-0">
                        {item.badge > 99 ? "99+" : item.badge}
                      </span>
                    ) : null}
                  </Link>
                );
              })}

              {user.role === "ADMIN" ? (
                <Link
                  href="/admin"
                  className="min-h-[44px] px-3.5 rounded-xl flex items-center gap-2.5 text-sm font-semibold text-[#9A5138] hover:bg-[#FAF1E4] transition-colors"
                >
                  <ShieldCheck className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span>Quản trị (Admin)</span>
                </Link>
              ) : null}

              <div className="pt-2 mt-2 border-t border-[#E8D9C8]">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full min-h-[44px] px-3.5 rounded-xl flex items-center gap-2.5 text-sm font-semibold text-[#A62B2B] hover:bg-[#FCECEC] transition-colors cursor-pointer text-left"
                >
                  <LogOut className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span>Đăng xuất</span>
                </button>
              </div>
            </nav>
          </aside>

          <div className="flex-1 min-w-0 w-full">{children}</div>
        </div>
      </div>
    </div>
  );
}
