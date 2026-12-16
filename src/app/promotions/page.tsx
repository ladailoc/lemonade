import type { Metadata } from "next";
import { PromotionsClient } from "@/components/promotions/PromotionsClient";

export const metadata: Metadata = {
  title: "Trung tâm Ưu đãi & Voucher | LEMONADE.",
  description:
    "Khám phá các mã giảm giá, miễn phí vận chuyển và ưu đãi thành viên đang áp dụng tại LEMONADE.",
};

export default function PromotionsPage() {
  return <PromotionsClient />;
}
