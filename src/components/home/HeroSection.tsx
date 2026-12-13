import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { EditorialImage } from "@/components/ui/EditorialImage";

export function HeroSection() {
  return (
    <section
      id="sec-hero"
      aria-labelledby="hero-heading"
      className="bg-[#F5B8A6] text-[#362720] overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-14 lg:py-0">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-8 lg:gap-12">
          {/* Left 60% Text Block (max 4 text elements above the fold) */}
          <div className="lg:col-span-7 py-2 lg:py-20 space-y-6">
            <h1
              id="hero-heading"
              className="font-display font-bold tracking-[-0.02em] leading-[1.04] text-[2.25rem] sm:text-5xl lg:text-[4.25rem] text-[#362720]"
            >
              YOUR EVERYDAY BEAUTY
            </h1>
            <p className="text-base sm:text-lg text-[#362720]/90 max-w-[46ch] leading-relaxed font-normal">
              A little glow, a lot of you. Mỹ phẩm trang điểm mỏng nhẹ, tôn vinh nét rạng rỡ tự nhiên mỗi ngày.
            </p>
            <div className="flex flex-wrap items-center gap-5 pt-2">
              <Link
                href="/products"
                className="min-h-[48px] px-7 rounded-lg bg-[#362720] text-[#FFF8EF] hover:bg-[#4A362C] text-sm sm:text-base font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shadow-[0_2px_8px_rgba(54,39,32,0.12)]"
              >
                <span>Khám phá ngay</span>
                <ArrowRight className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
              </Link>
              <Link
                href="/about"
                className="min-h-[44px] inline-flex items-center gap-1.5 text-sm sm:text-base font-semibold text-[#362720] underline underline-offset-4 decoration-[#362720]/60 hover:text-[#9A5138] transition-colors whitespace-nowrap"
              >
                <span>Câu chuyện LEMONADE.</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Right 40% Editorial Visual */}
          <div className="lg:col-span-5">
            <div className="relative aspect-[4/5] lg:aspect-auto lg:h-[600px] w-full rounded-2xl lg:rounded-none overflow-hidden bg-[#FFF8EF] shadow-[0_8px_24px_rgba(54,39,32,0.10)] lg:shadow-none">
              <EditorialImage
                src="/images/brand/hero-editorial.png"
                alt="LEMONADE. YOUR EVERYDAY BEAUTY — Bộ sưu tập trang điểm hằng ngày"
                loading="eager"
                width={720}
                height={900}
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
