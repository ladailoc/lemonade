import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";

export default function NotFound() {
  return (
    <div className="bg-[#FFF8EF] text-[#362720] py-20 sm:py-28 px-4 sm:px-6 lg:px-10">
      <div className="max-w-xl mx-auto text-center">
        <div className="w-16 h-16 rounded-full bg-[#F5D78E] border border-[#C98064]/40 flex items-center justify-center mx-auto mb-6">
          <Compass className="w-7 h-7 text-[#362720]" strokeWidth={1.5} aria-hidden="true" />
        </div>
        <p className="font-display text-6xl sm:text-7xl font-bold text-[#9A5138] leading-none">
          404
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#362720] mt-4">
          Không tìm thấy trang
        </h1>
        <p className="text-base text-[#5F4B41] mt-3 leading-relaxed">
          Trang bạn tìm kiếm không tồn tại, sản phẩm đã ngừng kinh doanh hoặc đường dẫn đã được thay đổi.
        </p>
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/"
            className="w-full sm:w-auto min-h-[44px] px-6 rounded-lg bg-[#362720] text-[#FFF8EF] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#4A362C] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Về trang chủ</span>
          </Link>
          <Link
            href="/products"
            className="w-full sm:w-auto min-h-[44px] px-6 rounded-lg border border-[#362720] text-[#362720] text-sm font-semibold inline-flex items-center justify-center hover:bg-[#FAF1E4] transition-colors"
          >
            Xem sản phẩm
          </Link>
        </div>
      </div>
    </div>
  );
}
