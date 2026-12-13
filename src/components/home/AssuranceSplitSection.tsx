"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, RefreshCw, ShieldCheck, Truck } from "lucide-react";
import { useSiteConfig } from "@/store/site-config-context";
import { formatVnd } from "@/lib/formatters";
import { RevealSection } from "@/components/ui/RevealSection";
import { EditorialImage } from "@/components/ui/EditorialImage";

export function AssuranceSplitSection() {
  const siteConfig = useSiteConfig();
  const threshold = formatVnd(siteConfig.shipping.freeShipThreshold);
  const fee = formatVnd(siteConfig.shipping.standardFee);

  const assurances = [
    {
      icon: Truck,
      title: `Miễn phí vận chuyển từ ${threshold}`,
      desc: `Đơn hàng dưới ${threshold} áp dụng đồng giá ${fee} toàn quốc với thông báo cước minh bạch trước khi đặt.`,
    },
    {
      icon: RefreshCw,
      title: "Chính sách đổi trả rõ ràng 7 ngày",
      desc: "Hỗ trợ đổi trả nếu sản phẩm gặp lỗi vận chuyển hoặc sai phân loại màu sắc khi còn nguyên niêm phong.",
    },
    {
      icon: ShieldCheck,
      title: "Thanh toán COD & Sandbox thử nghiệm",
      desc: "Hỗ trợ thanh toán khi nhận hàng (COD) hoặc trải nghiệm luồng chuyển khoản QR trong môi trường Sandbox.",
    },
  ];

  return (
    <RevealSection
      id="sec-assurance"
      aria-labelledby="assurance-heading"
      className="bg-[#F5B8A6] text-[#362720] py-12 sm:py-16 lg:py-24"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left 50%: Brand Story Editorial Visuals */}
          <div className="lg:col-span-6 grid grid-cols-12 gap-4 items-end">
            <div className="col-span-8 aspect-[4/5] rounded-2xl overflow-hidden bg-[#FFF8EF] border border-[#E8D9C8] shadow-[0_8px_24px_rgba(54,39,32,0.10)]">
              <EditorialImage
                src="/images/brand/brand-story.png"
                alt="Câu chuyện thương hiệu và triết lý vẻ đẹp LEMONADE."
                width={600}
                height={750}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="col-span-4 aspect-[3/4] rounded-xl overflow-hidden bg-[#FFF8EF] border border-[#E8D9C8]">
              <EditorialImage
                src="/images/inspiration/inspo-4.png"
                alt="Phong cách trang điểm hằng ngày LEMONADE"
                width={320}
                height={420}
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {/* Right 50%: 3 Factual Assurances */}
          <div className="lg:col-span-6 space-y-6">
            <h2
              id="assurance-heading"
              className="font-display text-3xl sm:text-4xl font-semibold text-[#362720]"
            >
              Trải nghiệm mua sắm minh bạch
            </h2>

            <div className="space-y-4">
              {assurances.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-xl bg-[#FFF8EF] border border-[#E8D9C8] p-4 sm:p-5 flex items-start gap-4"
                  >
                    <div className="w-10 h-10 rounded-lg bg-[#F5D78E] text-[#362720] flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-sans text-base font-semibold text-[#362720]">
                        {item.title}
                      </h3>
                      <p className="text-sm text-[#5F4B41] mt-1 leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href="/policies/shipping"
                className="min-h-[44px] px-5 rounded-lg bg-[#362720] text-[#FFF8EF] hover:bg-[#4A362C] text-sm font-semibold inline-flex items-center gap-2 transition-colors"
              >
                <span>Xem chính sách giao hàng</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              </Link>
              <Link
                href="/about"
                className="min-h-[44px] px-4 rounded-lg border border-[#362720] text-[#362720] hover:bg-[#FFF8EF] text-sm font-semibold inline-flex items-center transition-colors"
              >
                Về LEMONADE.
              </Link>
            </div>
          </div>
        </div>
      </div>
    </RevealSection>
  );
}
