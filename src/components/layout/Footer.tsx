"use client";

import React from "react";
import Link from "next/link";
import { Mail, Phone, Users } from "lucide-react";
import { useSiteConfig } from "@/store/site-config-context";

export function Footer() {
  const siteConfig = useSiteConfig();
  const { brandName, tagline, groupInfo } = siteConfig;

  return (
    <footer
      id="sec-footer"
      className="dark-surface bg-[#362720] text-[#FFF8EF] border-t border-[#5F4B41]/40"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-14 lg:py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Column 1: Brand & Slogan */}
          <div className="space-y-4">
            <Link href="/" className="font-display text-3xl font-bold tracking-tight text-[#FFF8EF] inline-block">
              {brandName}
            </Link>
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#F5D78E]">
              {tagline}
            </p>
            <p className="text-sm text-[#EBDCCB] leading-relaxed">
              Cửa hàng mỹ phẩm trực tuyến lấy cảm hứng từ vẻ đẹp tự nhiên, rạng rỡ mỗi ngày dành cho người Việt.
            </p>
          </div>

          {/* Column 2: Explore & Support */}
          <div>
            <h3 className="font-sans text-sm font-semibold uppercase tracking-wider text-[#F5D78E] mb-4">
              Khám phá &amp; Hỗ trợ
            </h3>
            <ul className="space-y-2.5 text-sm text-[#EBDCCB]">
              <li>
                <Link href="/about" className="hover:text-[#F5D78E] transition-colors">
                  Câu chuyện LEMONADE.
                </Link>
              </li>
              <li>
                <Link href="/products" className="hover:text-[#F5D78E] transition-colors">
                  Tất cả sản phẩm
                </Link>
              </li>
              <li>
                <Link href="/promotions" className="hover:text-[#F5D78E] transition-colors">
                  Trung tâm ưu đãi &amp; Voucher
                </Link>
              </li>
              <li>
                <Link href="/blog" className="hover:text-[#F5D78E] transition-colors">
                  Blog làm đẹp
                </Link>
              </li>
              <li>
                <Link href="/track-order" className="hover:text-[#F5D78E] transition-colors">
                  Tra cứu đơn hàng
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-[#F5D78E] transition-colors">
                  Liên hệ hỗ trợ
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Policies */}
          <div>
            <h3 className="font-sans text-sm font-semibold uppercase tracking-wider text-[#F5D78E] mb-4">
              Chính sách &amp; Thông tin
            </h3>
            <ul className="space-y-2.5 text-sm text-[#EBDCCB]">
              <li>
                <Link href="/policies/shipping" className="hover:text-[#F5D78E] transition-colors">
                  Chính sách vận chuyển
                </Link>
              </li>
              <li>
                <Link href="/policies/payment" className="hover:text-[#F5D78E] transition-colors">
                  Chính sách thanh toán (COD &amp; Sandbox)
                </Link>
              </li>
              <li>
                <Link href="/policies/return" className="hover:text-[#F5D78E] transition-colors">
                  Chính sách đổi trả
                </Link>
              </li>
              <li>
                <Link href="/policies/privacy" className="hover:text-[#F5D78E] transition-colors">
                  Chính sách bảo mật
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Centralized Nhóm 4 Info */}
          <div className="space-y-3">
            <h3 className="font-sans text-sm font-semibold uppercase tracking-wider text-[#F5D78E] mb-4">
              Thông tin Nhóm thực hiện
            </h3>
            <div className="space-y-2 text-sm text-[#EBDCCB]">
              <p>
                <span className="text-[#FFF8EF] font-semibold">Đơn vị:</span>{" "}
                {groupInfo.groupName}
              </p>
              <p>
                <span className="text-[#FFF8EF] font-semibold">Môn học:</span>{" "}
                {groupInfo.course}
              </p>
              <p>
                <span className="text-[#FFF8EF] font-semibold">Giảng viên hướng dẫn:</span>{" "}
                {groupInfo.lecturer}
              </p>
              <p className="flex items-center gap-2 pt-1">
                <Mail className="w-4 h-4 text-[#F5D78E] shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <a
                  href={`mailto:${groupInfo.email}`}
                  className="hover:text-[#F5D78E] transition-colors break-anywhere"
                >
                  {groupInfo.email}
                </a>
              </p>
              <p className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#F5D78E] shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <a
                  href={`tel:${groupInfo.phone}`}
                  className="hover:text-[#F5D78E] transition-colors tabular-nums"
                >
                  {groupInfo.phone}
                </a>
              </p>
            </div>
          </div>
        </div>

        {/* Full-Width 11-Member Roster Strip */}
        <div className="mt-10 pt-8 border-t border-[#5F4B41]/60">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#F5D78E] mb-4">
            <Users className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>Thành viên {groupInfo.groupName} ({groupInfo.members.length} thành viên)</span>
          </div>
          <ol className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-2 text-sm text-[#EBDCCB]">
            {groupInfo.members.map((member) => (
              <li key={member.order} className="flex items-baseline gap-1.5">
                <span className="text-[#F5D78E] font-semibold tabular-nums">
                  {member.order}.
                </span>
                <span>{member.name}</span>
              </li>
            ))}
          </ol>
        </div>

        {/* Mandatory Academic Disclaimer */}
        <div className="mt-8 pt-6 border-t border-[#5F4B41]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[#EBDCCB]">
          <p className="leading-relaxed text-[#FFF8EF] font-medium">
            {groupInfo.disclaimer}
          </p>
          <p className="text-[#EBDCCB] shrink-0">
            © 2026 {brandName} — {groupInfo.groupName} ({groupInfo.course})
          </p>
        </div>
      </div>
    </footer>
  );
}
