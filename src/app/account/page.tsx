import React from "react";
import type { Metadata } from "next";
import { AccountProfileClient } from "@/components/account/AccountProfileClient";

export const metadata: Metadata = {
  title: "Hồ sơ tài khoản",
  robots: { index: false, follow: false },
};

export default function AccountPage() {
  return <AccountProfileClient />;
}
