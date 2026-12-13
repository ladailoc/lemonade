import React from "react";
import type { Metadata } from "next";
import { PaymentSandboxClient } from "@/components/checkout/PaymentSandboxClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Thanh toán Sandbox",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function PaymentPage({
  params,
}: {
  params: Promise<{ orderCode: string }>;
}) {
  const { orderCode } = await params;
  return <PaymentSandboxClient orderCode={decodeURIComponent(orderCode)} />;
}
