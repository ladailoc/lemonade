"use client";

import React from "react";
import Link from "next/link";
import { useSiteConfig } from "@/store/site-config-context";

const POLICY_NAV = [
  { href: "/policies/shipping", key: "shipping", label: "Chính sách vận chuyển" },
  { href: "/policies/payment", key: "payment", label: "Chính sách thanh toán" },
  { href: "/policies/return", key: "return", label: "Chính sách đổi trả" },
  { href: "/policies/privacy", key: "privacy", label: "Chính sách bảo mật" },
];

export function PolicyLayout({
  activeKey,
  title,
  children,
}: {
  activeKey: "shipping" | "payment" | "return" | "privacy";
  title: string;
  children: React.ReactNode;
}) {
  const siteConfig = useSiteConfig();

  return (
    <div className="bg-[#FFF8EF] text-[#362720] py-10 sm:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Sidebar Nav */}
          <aside className="lg:col-span-3">
            <nav
              aria-label="Danh mục chính sách"
              className="rounded-2xl bg-[#FAF1E4] border border-[#E8D9C8] p-4 space-y-1.5"
            >
              <p className="px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-[#9A5138]">
                Chính sách cửa hàng
              </p>
              {POLICY_NAV.map((item) => {
                const active = item.key === activeKey;
                return (
                  <Link
                    key={item.key}
                    href={item.href}
                    className={`min-h-[44px] px-3.5 rounded-lg flex items-center text-sm font-medium transition-colors ${
                      active
                        ? "bg-[#362720] text-[#FFF8EF] font-semibold"
                        : "text-[#362720] hover:bg-[#FFF8EF]"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </aside>

          {/* Policy Prose */}
          <article className="lg:col-span-9 rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] p-6 sm:p-10">
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-[#362720] pb-5 border-b border-[#E8D9C8]">
              {title}
            </h1>
            <div className="mt-6 space-y-5 prose-measure text-sm sm:text-base text-[#362720] leading-relaxed">
              {children}
            </div>
            <div className="mt-8 pt-6 border-t border-[#E8D9C8] text-xs sm:text-sm text-[#5F4B41] space-y-1">
              <p>
                <strong>Hỗ trợ trực tiếp ({siteConfig.groupInfo.groupName}):</strong>{" "}
                Email{" "}
                <a
                  href={`mailto:${siteConfig.groupInfo.email}`}
                  className="text-[#9A5138] hover:underline"
                >
                  {siteConfig.groupInfo.email}
                </a>{" "}
                • SĐT{" "}
                <a
                  href={`tel:${siteConfig.groupInfo.phone}`}
                  className="text-[#9A5138] hover:underline tabular-nums"
                >
                  {siteConfig.groupInfo.phone}
                </a>
              </p>
              <p>{siteConfig.groupInfo.disclaimer}</p>
            </div>
          </article>
        </div>
      </div>
    </div>
  );
}
