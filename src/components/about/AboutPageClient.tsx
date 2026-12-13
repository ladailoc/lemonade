"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useSiteConfig } from "@/store/site-config-context";
import { EditorialImage } from "@/components/ui/EditorialImage";

export function AboutPageClient() {
  const siteConfig = useSiteConfig();
  const { groupInfo } = siteConfig;

  return (
    <div className="text-[#362720]">
      {/* Section 1: Title Banner (Cream) */}
      <section className="bg-[#FFF8EF] py-14 sm:py-20 border-b border-[#E8D9C8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#9A5138] mb-3">
            Câu chuyện thương hiệu
          </p>
          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-[#362720] max-w-[18ch] leading-[1.06]">
            Câu chuyện LEMONADE.
          </h1>
          <p className="mt-4 text-lg sm:text-xl text-[#5F4B41] max-w-[54ch] leading-relaxed">
            {siteConfig.tagline} — Tôn vinh vẻ đẹp giản dị, tươi tắn và dễ ứng dụng trong từng khoảnh khắc đời thường.
          </p>
        </div>
      </section>

      {/* Section 2: Asymmetric Story Split (Peach) */}
      <section className="bg-[#F5B8A6] py-14 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 aspect-[4/5] rounded-2xl overflow-hidden bg-[#FFF8EF] border border-[#E8D9C8] shadow-[0_8px_24px_rgba(54,39,32,0.10)]">
            <EditorialImage
              src="/images/brand/brand-story.png"
              alt="Tinh thần trang điểm tự nhiên của LEMONADE."
              width={720}
              height={900}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-6 space-y-5">
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#362720]">
              Mỹ phẩm dành cho nhịp sống năng động của người Việt
            </h2>
            <p className="text-base text-[#362720]/90 leading-relaxed prose-measure">
              LEMONADE. được định hình từ mong muốn giúp việc trang điểm mỗi sáng trở nên nhẹ nhàng và gần gũi hơn. Thay vì những bước cầu kỳ hay bảng màu khó phối, mỗi sản phẩm tập trung vào kết cấu mỏng thoáng, độ bám tự nhiên và sắc độ tôn da.
            </p>
            <p className="text-base text-[#362720]/90 leading-relaxed prose-measure">
              Dù bạn là sinh viên đang chuẩn bị đến giảng đường hay người đi làm cần vẻ ngoài tươi tắn suốt ngày dài, một chút son kem hay lớp phấn nước mỏng nhẹ đều có thể khơi dậy sự tự tin tự nhiên vốn có.
            </p>
          </div>
        </div>
      </section>

      {/* Section 3: Values & Formulation Approach (White) */}
      <section className="bg-[#FFFFFF] py-14 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#362720] mb-10">
            Giá trị cốt lõi trong từng sản phẩm
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                num: "01",
                title: "Dễ sử dụng mỗi ngày",
                desc: "Thiết kế đầu cọ, bông phấn và chất kem tối ưu để ai cũng có thể tự trang điểm nhanh gọn trong vài phút.",
              },
              {
                num: "02",
                title: "Phù hợp khí hậu nhiệt đới",
                desc: "Ưu tiên kết cấu ráo mịn, hạn chế bết dính và giữ lớp trang điểm hài hòa dưới thời tiết nóng ẩm.",
              },
              {
                num: "03",
                title: "Thông tin minh bạch",
                desc: "Mỗi trang sản phẩm trình bày rõ dung tích, bảng thành phần tham khảo, hướng dẫn sử dụng và tồn kho thực tế.",
              },
            ].map((val) => (
              <div key={val.num} className="border-t-2 border-[#362720] pt-5">
                <span className="font-display text-3xl font-bold text-[#9A5138]">{val.num}</span>
                <h3 className="font-display text-2xl font-semibold text-[#362720] mt-2">
                  {val.title}
                </h3>
                <p className="text-sm text-[#5F4B41] mt-2 leading-relaxed">{val.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 4: Academic Transparency Block (Cream + Butter Card) */}
      <section className="bg-[#FFF8EF] py-14 sm:py-20 border-t border-[#E8D9C8]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-10">
          <div className="rounded-2xl bg-[#F5D78E] text-[#362720] border border-[#C98064]/50 p-6 sm:p-10">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#362720]/80">
              Thông tin dự án học phần
            </p>
            <h2 className="font-display text-3xl font-semibold text-[#362720] mt-2">
              {groupInfo.groupName} — Môn {groupInfo.course}
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#362720] leading-relaxed prose-measure">
              {groupInfo.disclaimer} Toàn bộ luồng tìm kiếm sản phẩm, giỏ hàng, đặt hàng, thanh toán Sandbox thử nghiệm và tra cứu đơn hàng được thiết kế nhằm thực hành trọn vẹn kiến trúc thương mại điện tử hiện đại.
            </p>
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-4 pt-5 border-t border-[#362720]/20 text-sm">
              <div>
                <p className="text-xs uppercase text-[#5F4B41]">Giảng viên hướng dẫn</p>
                <p className="font-semibold mt-0.5">{groupInfo.lecturer}</p>
              </div>
              <div>
                <p className="text-xs uppercase text-[#5F4B41]">Email nhóm</p>
                <p className="font-semibold mt-0.5 break-anywhere">{groupInfo.email}</p>
              </div>
              <div>
                <p className="text-xs uppercase text-[#5F4B41]">Số điện thoại</p>
                <p className="font-semibold mt-0.5 tabular-nums">{groupInfo.phone}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 5: Closing CTA (Espresso) */}
      <section className="dark-surface bg-[#362720] text-[#FFF8EF] py-14 sm:py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-10 text-center">
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#FFF8EF]">
            Sẵn sàng khám phá sắc màu phù hợp với bạn?
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#EBDCCB] max-w-[50ch] mx-auto">
            Xem danh sách sản phẩm từ Son môi, Trang điểm mặt đến Trang điểm mắt hoặc gửi tin nhắn cho Nhóm 4 nếu bạn cần hỗ trợ.
          </p>
          <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/products"
              className="w-full sm:w-auto min-h-[48px] px-7 rounded-lg bg-[#F5D78E] text-[#362720] hover:bg-[#EFC96E] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <span>Xem sản phẩm</span>
              <ArrowRight className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
            </Link>
            <Link
              href="/contact"
              className="w-full sm:w-auto min-h-[48px] px-7 rounded-lg border border-[#FFF8EF] text-[#FFF8EF] hover:bg-[#FFF8EF] hover:text-[#362720] text-sm font-semibold inline-flex items-center justify-center transition-colors"
            >
              Liên hệ với chúng tôi
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
