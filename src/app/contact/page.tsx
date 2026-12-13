import type { Metadata } from "next";
import { ContactClient } from "@/components/contact/ContactClient";

export const metadata: Metadata = {
  title: "Liên hệ",
  description: "Liên hệ LEMONADE. — Nhóm 4 môn Thương mại điện tử.",
};

export default function ContactPage() {
  return <ContactClient />;
}
