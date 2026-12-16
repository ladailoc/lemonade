"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  FolderTree,
  Mail,
  MessageCircle,
  Package,
  ShieldAlert,
  ShoppingBag,
  Star,
  Ticket,
  Users,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { AdminOverviewPanel } from "@/components/admin/AdminOverviewPanel";
import { AdminOrdersPanel } from "@/components/admin/AdminOrdersPanel";
import {
  AdminCategoriesPanel,
  AdminCouponsPanel,
  AdminProductsPanel,
} from "@/components/admin/AdminCatalogPanel";
import {
  AdminContactsAndAuditPanel,
  AdminCustomersPanel,
  AdminReviewsPanel,
} from "@/components/admin/AdminOpsPanel";

type AdminTab =
  | "overview"
  | "orders"
  | "products"
  | "categories"
  | "coupons"
  | "reviews"
  | "customers"
  | "contacts"
  | "support";

const ADMIN_TABS: Array<{
  id: AdminTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "overview", label: "Tổng quan", icon: BarChart3 },
  { id: "orders", label: "Đơn hàng", icon: ShoppingBag },
  { id: "products", label: "Sản phẩm & Kho", icon: Package },
  { id: "categories", label: "Danh mục", icon: FolderTree },
  { id: "coupons", label: "Voucher", icon: Ticket },
  { id: "reviews", label: "Đánh giá", icon: Star },
  { id: "customers", label: "Khách hàng", icon: Users },
  { id: "contacts", label: "Liên hệ & Log", icon: Mail },
  { id: "support", label: "Hỗ trợ Chat", icon: MessageCircle },
];

export function AdminDashboardClient({
  supportPanelSlot,
}: {
  supportPanelSlot?: React.ReactNode;
}) {
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");

  useEffect(() => {
    if (!isLoading && user === null) {
      router.replace("/login?redirect=/admin");
    }
  }, [isLoading, user, router]);

  if (isLoading || !user) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-14">
        <div className="h-24 rounded-2xl bg-[#F3E6D6] animate-pulse mb-6" />
        <div className="h-96 rounded-2xl bg-[#F3E6D6] animate-pulse" />
      </div>
    );
  }

  if (user.role !== "ADMIN") {
    return (
      <div className="bg-[#FFF8EF] text-[#362720] py-16 px-4">
        <div className="max-w-lg mx-auto rounded-2xl bg-[#FFFFFF] border border-[#E8ACAC] p-8 text-center space-y-4">
          <ShieldAlert className="w-10 h-10 text-[#A62B2B] mx-auto" aria-hidden="true" />
          <h1 className="font-display text-3xl font-bold text-[#362720]">
            403 — Không có quyền truy cập Quản trị
          </h1>
          <p className="text-sm text-[#5F4B41]">
            Khu vực này chỉ dành cho tài khoản Quản trị viên LEMONADE.
          </p>
          <Link
            href="/"
            className="min-h-[44px] px-6 rounded-lg bg-[#362720] text-[#FFF8EF] text-sm font-semibold inline-flex items-center justify-center"
          >
            Về trang chủ
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#FFF8EF] text-[#362720] py-8 sm:py-10 min-h-[75vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 space-y-6">
        <div className="rounded-2xl bg-[#362720] text-[#FFF8EF] p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="inline-flex rounded-full bg-[#F5D78E] text-[#362720] px-3 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em]">
              ADMIN CONSOLE (9 PHÂN HỆ)
            </span>
            <h1 className="font-display text-3xl font-bold mt-2">
              Bảng điều khiển LEMONADE.
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-[#EBDCCB]">
            Quản trị viên: <strong className="text-[#FFF8EF]">{user.email}</strong>
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Sidebar / Mobile Scroll Tabs */}
          <nav
            aria-label="Phân hệ quản trị"
            className="lg:col-span-3 flex lg:flex-col gap-1.5 overflow-x-auto pb-2 lg:pb-0 rounded-2xl lg:bg-[#FFFFFF] lg:border lg:border-[#E8D9C8] lg:p-3"
          >
            {ADMIN_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[44px] px-3.5 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? "bg-[#362720] text-[#FFF8EF]"
                      : "bg-[#FFFFFF] lg:bg-transparent text-[#362720] hover:bg-[#FAF1E4] border border-[#E8D9C8] lg:border-0"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Main Content Panel */}
          <main className="lg:col-span-9 rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] p-5 sm:p-7 shadow-[0_2px_8px_rgba(54,39,32,0.06)] min-w-0">
            {activeTab === "overview" ? <AdminOverviewPanel /> : null}
            {activeTab === "orders" ? <AdminOrdersPanel /> : null}
            {activeTab === "products" ? <AdminProductsPanel /> : null}
            {activeTab === "categories" ? <AdminCategoriesPanel /> : null}
            {activeTab === "coupons" ? <AdminCouponsPanel /> : null}
            {activeTab === "reviews" ? <AdminReviewsPanel /> : null}
            {activeTab === "customers" ? <AdminCustomersPanel /> : null}
            {activeTab === "contacts" ? <AdminContactsAndAuditPanel /> : null}
            {activeTab === "support" ? (
              supportPanelSlot ?? (
                <p className="text-sm text-[#5F4B41]">
                  Phân hệ Hỗ trợ Khách hàng LEMONADE. Care đang được kích hoạt...
                </p>
              )
            ) : null}
          </main>
        </div>
      </div>
    </div>
  );
}
