import React from "react";
import { RevealSection } from "@/components/ui/RevealSection";

const PILLARS = [
  {
    title: "Tôn vinh sắc da Việt",
    desc: "Bảng màu được tinh chỉnh phù hợp với tông da ấm và trung tính tự nhiên của người Việt.",
  },
  {
    title: "Kết cấu mỏng nhẹ",
    desc: "Chất son và lớp nền thoáng mịn, dễ tán bằng tay hoặc cọ trong nhịp sống bận rộn.",
  },
  {
    title: "Bảng màu dễ ứng dụng",
    desc: "Từ đi học, đi làm đến dạo phố cuối tuần chỉ với vài bước trang điểm tinh gọn.",
  },
];

export function PhilosophyStrip() {
  return (
    <RevealSection
      id="sec-philosophy"
      aria-labelledby="philosophy-quote"
      className="dark-surface bg-[#362720] text-[#FFF8EF] py-14 sm:py-16 lg:py-20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
        <blockquote
          id="philosophy-quote"
          className="font-display italic text-2xl sm:text-3xl lg:text-4xl text-center text-[#FFF8EF] max-w-[62ch] mx-auto leading-snug"
        >
          “Vẻ đẹp mỗi ngày bắt đầu từ sự tự tin nhẹ nhàng — vừa đủ rạng rỡ, luôn là chính bạn.”
        </blockquote>

        <div className="mt-10 sm:mt-12 grid grid-cols-1 md:grid-cols-3 border-t border-[#5F4B41]/60">
          {PILLARS.map((pillar, idx) => (
            <div
              key={pillar.title}
              className={`pt-6 md:pt-8 md:px-6 ${
                idx > 0 ? "border-t md:border-t-0 md:border-l border-[#5F4B41]/60 mt-6 md:mt-0" : "md:pl-0"
              }`}
            >
              <h2 className="font-sans text-sm font-semibold uppercase tracking-[0.06em] text-[#F5D78E]">
                {pillar.title}
              </h2>
              <p className="mt-2 text-sm text-[#EBDCCB] leading-relaxed">
                {pillar.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </RevealSection>
  );
}
