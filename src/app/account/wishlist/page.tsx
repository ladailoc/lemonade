import React from "react";
import type { Metadata } from "next";
import { AccountWishlistClient } from "@/components/account/AccountWishlistClient";

export const metadata: Metadata = {
  title: "Sản phẩm yêu thích",
  robots: { index: false, follow: false },
};

export default function AccountWishlistPage() {
  return <AccountWishlistClient />;
}
