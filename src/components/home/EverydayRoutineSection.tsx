import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { CategoryItem } from "@/types/api";
import { RevealSection } from "@/components/ui/RevealSection";
import { EditorialImage } from "@/components/ui/EditorialImage";

export function EverydayRoutineSection({ categories }: { categories: CategoryItem[] }) {
  const findSlug = (keyword: string, fallback: string) =>
    categories.find((c) => `${c.name} ${c.slug}`.toLowerCase().includes(keyword))?.slug ||
    fallback;

  const faceSlug = findSlug("mặt", categories[1]?.slug || "trang-diem-mat");
  const eyeSlug = findSlug("mắt", categories[2]?.slug || faceSlug);
  const lipSlug = findSlug("son", categories[0]?.slug || "son-moi");

  const steps = [
    {
      num: "01",
      title: "Lớp nền ráo mịn tự nhiên",
      desc: "Bắt đầu với kem nền hoặc phấn nước mỏng nhẹ giúp đều màu da và kiềm dầu dịu nhẹ suốt cả ngày.",
      image: "/images/inspiration/inspo-1.png",
      alt: "Bước 01 — Trang điểm lớp nền tự nhiên LEMONADE",
      href: `/products/category/${faceSlug}`,
      cta: "Chọn sản phẩm nền",
    },
    {
      num: "02",
      title: "Điểm nhấn ánh nhìn thanh thoát",
      desc: "Chuốt mascara tơi mi kết hợp kẻ mày hoặc phấn mắt tông nâu đào cho đôi mắt có chiều sâu tinh tế.",
      image: "/images/inspiration/inspo-2.png",
      alt: "Bước 02 — Trang điểm mắt tinh tế LEMONADE",
      href: `/products/category/${eyeSlug}`,
      cta: "Chọn sản phẩm mắt",
    },
    {
      num: "03",
      title: "Hoàn thiện với sắc môi tươi tắn",
      desc: "Khóa lại vẻ rạng rỡ bằng son kem lì hoặc son bóng dưỡng ẩm mang sắc đào, cam đất hài hòa.",
      image: "/images/inspiration/inspo-3.png",
      alt: "Bước 03 — Son môi rạng rỡ mỗi ngày LEMONADE",
      href: `/products/category/${lipSlug}`,
      cta: "Chọn sắc son môi",
    },
  ];

  return (
    <RevealSection
      id="sec-routine"
      aria-labelledby="routine-heading"
      className="bg-[#FFF8EF] text-[#362720] py-12 sm:py-16 lg:py-24"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
        <div className="max-w-2xl mb-10 sm:mb-12">
          <h2
            id="routine-heading"
            className="font-display text-3xl sm:text-4xl font-semibold text-[#362720]"
          >
            Chu trình trang điểm 3 bước mỗi sáng
          </h2>
          <p className="text-sm sm:text-base text-[#5F4B41] mt-2 leading-relaxed">
            Gọn nhẹ trong 5 phút nhưng vẫn giữ được nét tươi tắn tự nhiên suốt ngày dài học tập và làm việc.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {steps.map((step) => (
            <article key={step.num} className="border-t-2 border-[#362720] pt-5 flex flex-col">
              <span className="font-display text-4xl font-bold text-[#9A5138] leading-none">
                {step.num}
              </span>
              <div className="mt-4 aspect-square w-full rounded-xl overflow-hidden bg-[#FAF1E4] border border-[#E8D9C8]">
                <EditorialImage
                  src={step.image}
                  alt={step.alt}
                  width={540}
                  height={540}
                  className="w-full h-full object-cover"
                />
              </div>
              <h3 className="font-display text-2xl font-semibold text-[#362720] mt-5">
                {step.title}
              </h3>
              <p className="text-sm text-[#5F4B41] mt-2 leading-relaxed flex-1">
                {step.desc}
              </p>
              <Link
                href={step.href}
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#362720] hover:text-[#9A5138] transition-colors"
              >
                <span>{step.cta}</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              </Link>
            </article>
          ))}
        </div>
      </div>
    </RevealSection>
  );
}
