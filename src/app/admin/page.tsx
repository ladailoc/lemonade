import type { Metadata } from "next";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";
import { AdminSupportPanel } from "@/components/admin/AdminSupportPanel";

export const metadata: Metadata = {
  title: "Quản trị hệ thống | LEMONADE.",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <AdminDashboardClient supportPanelSlot={<AdminSupportPanel />} />;
}
