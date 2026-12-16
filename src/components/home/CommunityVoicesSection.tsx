"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Quote, Star } from "lucide-react";
import { useSiteConfig } from "@/store/site-config-context";
import type { ReviewHighlightItem } from "@/types/api";
import { RevealSection } from "@/components/ui/RevealSection";

const SAMPLE_VOICES = [
  {
    quote:
      "Chất son kem mịn nhẹ, lên màu chuẩn chỉ sau một lần lướt và giữ cảm giác ẩm mượt suốt buổi sáng đi học.",
    author: "Minh Anh — TP. Hồ Chí Minh",
    productRef: "Dòng Son Kem Lì Matte Lip Cream",
  },
  {
    quote:
      "Tông phấn nước tiệp màu da tự nhiên, không bị xuống tông nhanh khi di chuyển ngoài trời nóng ẩm.",
    author: "Thảo Vy — Đà Nẵng",
    productRef: "Dòng Phấn Nước Glow Cushion",
  },
];

export function CommunityVoicesSection({
  highlights = [],
}: {
  highlights?: ReviewHighlightItem[];
}) {
  const siteConfig = useSiteConfig();
  const hasRealReviews = highlights.length > 0;

  return (
    <RevealSection
      id="sec-community-voices"
      aria-labelledby="community-voices-heading"
      className="dark-surface bg-[#362720] text-[#FFF8EF] py-14 sm:py-16 lg:py-24"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left 7 Cols: Verified Customer Reviews OR Mandatory Sample Disclosure */}
          <div className="lg:col-span-7 space-y-6">
            <div>
              <h2
                id="community-voices-heading"
                className="font-display text-3xl sm:text-4xl font-semibold text-[#FFF8EF]"
              >
                Cảm nhận trải nghiệm sản phẩm
              </h2>
              {hasRealReviews ? (
                <p className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-[#EAF5EE] text-[#1E6B47] px-3 py-1 text-xs font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Đánh giá thực tế từ đơn hàng đã hoàn thành</span>
                </p>
              ) : (
                <p className="mt-2 inline-block rounded-md bg-[#F5D78E] text-[#362720] px-3 py-1 text-xs font-semibold">
                  [Đánh giá mẫu minh họa — Chưa có đánh giá thực tế từ khách hàng]
                </p>
              )}
            </div>

            {hasRealReviews ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {highlights.slice(0, 2).map((item) => (
                  <figure
                    key={item.id}
                    className="rounded-xl border border-[#5F4B41]/70 bg-[#433129] p-5 sm:p-6 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-1 text-[#F5D78E] mb-3">
                        {Array.from({ length: 5 }).map((_, idx) => (
                          <Star
                            key={idx}
                            className={`w-4 h-4 ${
                              idx < item.rating ? "fill-[#F5D78E]" : "opacity-30"
                            }`}
                            aria-hidden="true"
                          />
                        ))}
                      </div>
                      <blockquote className="text-sm sm:text-base text-[#FFF8EF] leading-relaxed line-clamp-4">
                        “{item.comment}”
                      </blockquote>
                    </div>
                    <figcaption className="mt-5 pt-4 border-t border-[#5F4B41]/60">
                      <p className="text-sm font-semibold text-[#F5D78E]">{item.authorName}</p>
                      <Link
                        href={`/products/${item.productSlug}`}
                        className="text-xs text-[#EBDCCB] hover:text-[#F5D78E] underline mt-0.5 inline-block"
                      >
                        {item.productName}
                      </Link>
                    </figcaption>
                  </figure>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {SAMPLE_VOICES.map((item) => (
                  <figure
                    key={item.author}
                    className="rounded-xl border border-[#5F4B41]/70 bg-[#433129] p-5 sm:p-6 flex flex-col justify-between"
                  >
                    <div>
                      <Quote
                        className="w-5 h-5 text-[#F5D78E] mb-3"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                      <blockquote className="text-sm sm:text-base text-[#FFF8EF] leading-relaxed">
                        “{item.quote}”
                      </blockquote>
                    </div>
                    <figcaption className="mt-5 pt-4 border-t border-[#5F4B41]/60">
                      <p className="text-sm font-semibold text-[#F5D78E]">{item.author}</p>
                      <p className="text-xs text-[#EBDCCB] mt-0.5">{item.productRef}</p>
                    </figcaption>
                  </figure>
                ))}
              </div>
            )}
          </div>

          {/* Right 5 Cols: Academic Transparency Card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl bg-[#FFF8EF] text-[#362720] p-6 sm:p-8 border border-[#E8D9C8]">
              <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#9A5138]">
                Minh bạch đồ án học phần
              </p>
              <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#362720] mt-2">
                {siteConfig.groupInfo.groupName} — {siteConfig.groupInfo.course}
              </h3>
              <p className="text-sm text-[#5F4B41] mt-3 leading-relaxed">
                {siteConfig.groupInfo.disclaimer}
              </p>
              <p className="text-sm text-[#362720] mt-3">
                <span className="font-semibold">Giảng viên hướng dẫn:</span>{" "}
                {siteConfig.groupInfo.lecturer}
              </p>
              <Link
                href="/about"
                className="mt-6 min-h-[44px] px-5 rounded-lg bg-[#362720] text-[#FFF8EF] hover:bg-[#4A362C] text-sm font-semibold inline-flex items-center gap-2 transition-colors"
              >
                <span>Tìm hiểu câu chuyện dự án</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </RevealSection>
  );
}
