import React from "react";
import type { Metadata } from "next";
import { AccountOrderDetailClient } from "@/components/account/AccountOrderDetailClient";

export const metadata: Metadata = {
  title: "Chi tiết đơn hàng",
  robots: { index: false, follow: false },
};

export default async function AccountOrderDetailPage({
  params,
}: {
  params: Promise<{ orderCode: string }>;
}) {
  const { orderCode } = await params;
  return <AccountOrderDetailClient orderCode={decodeURIComponent(orderCode)} />;
}
