import React from "react";
import type { Metadata } from "next";
import { AccountAddressesClient } from "@/components/account/AccountAddressesClient";

export const metadata: Metadata = {
  title: "Sổ địa chỉ",
  robots: { index: false, follow: false },
};

export default function AccountAddressesPage() {
  return <AccountAddressesClient />;
}
