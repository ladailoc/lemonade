import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { RevealSection } from "@/components/ui/RevealSection";
import { EditorialImage } from "@/components/ui/EditorialImage";

export function SignatureGlowSpotlight() {
  return (
    <RevealSection
      id="sec-spotlight-peak"
      aria-labelledby="spotlight-heading"
      className="bg-[#F5B8A6] text-[#362720] py-14 sm:py-20 lg:py-28"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-6 lg:gap-0">
          {/* Left 55% Macro Editorial Visual */}
          <div className="lg:col-span-7">
            <div className="aspect-[3/4] sm:aspect-[4/3] lg:aspect-[4/4.3] w-full rounded-2xl overflow-hidden bg-[#FAF1E4] shadow-[0_16px_40px_rgba(54,39,32,0.16)]">
              <EditorialImage
                src="/images/brand/promo-banner.png"
                alt="Bộ sưu tập Signature Glow — Kết cấu căng mọng tự nhiên"
                width={840}
                height={900}
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {/* Right Overlapping Cream Editorial Card */}
          <div className="lg:col-span-5 lg:-ml-16 relative z-10">
            <div className="bg-[#FFF8EF] rounded-2xl border border-[#E8D9C8] p-6 sm:p-8 lg:p-10 shadow-[0_16px_40px_rgba(54,39,32,0.16)]">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#9A5138]">
                Bộ sưu tập đặc trưng
              </p>
              <h2
                id="spotlight-heading"
                className="font-display text-3xl sm:text-4xl font-semibold text-[#362720] mt-2 leading-tight"
              >
                Căng mọng tự nhiên suốt ngày dài
              </h2>
              <p className="mt-4 text-sm sm:text-base text-[#5F4B41] leading-relaxed prose-measure">
                Kết hợp sắc độ ấm dịu của đào chín và vàng bơ, dòng sản phẩm chủ đạo mang lại độ che phủ thoáng nhẹ cùng hiệu ứng ánh satin mịn mượt, không gây bí da dưới khí hậu nhiệt đới.
              </p>

              <dl className="mt-6 grid grid-cols-2 gap-4 pt-6 border-t border-[#E8D9C8] text-sm">
                <div>
                  <dt className="text-xs uppercase tracking-wider text-[#5F4B41]">Kết cấu</dt>
                  <dd className="font-semibold text-[#362720] mt-0.5">Mỏng nhẹ, tệp da</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wider text-[#5F4B41]">Bảng sắc độ</dt>
                  <dd className="font-semibold text-[#362720] mt-0.5">Đào, san hô, cam đất</dd>
                </div>
              </dl>

              <div className="mt-7">
                <Link
                  href="/products?sort=featured"
                  className="min-h-[48px] px-6 rounded-lg bg-[#362720] text-[#FFF8EF] hover:bg-[#4A362C] text-sm font-semibold inline-flex items-center gap-2 transition-colors"
                >
                  <span>Khám phá bộ sưu tập</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </RevealSection>
  );
}
