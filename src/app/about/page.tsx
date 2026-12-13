import type { Metadata } from "next";
import { AboutPageClient } from "@/components/about/AboutPageClient";

export const metadata: Metadata = {
  title: "Giới thiệu",
  description:
    "Câu chuyện thương hiệu LEMONADE. — YOUR EVERYDAY BEAUTY và thông tin học phần Thương mại điện tử (Nhóm 4).",
};

export default function AboutPage() {
  return <AboutPageClient />;
}
