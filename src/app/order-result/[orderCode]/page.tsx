import React from "react";
import type { Metadata } from "next";
import { OrderResultClient } from "@/components/checkout/OrderResultClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Kết quả đơn hàng",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function OrderResultPage({
  params,
}: {
  params: Promise<{ orderCode: string }>;
}) {
  const { orderCode } = await params;
  return <OrderResultClient orderCode={decodeURIComponent(orderCode)} />;
}
