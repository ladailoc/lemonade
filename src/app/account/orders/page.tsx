import React from "react";
import type { Metadata } from "next";
import { AccountOrdersClient } from "@/components/account/AccountOrdersClient";

export const metadata: Metadata = {
  title: "Đơn hàng của tôi",
  robots: { index: false, follow: false },
};

export default function AccountOrdersPage() {
  return <AccountOrdersClient />;
}
