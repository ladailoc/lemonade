import React from "react";
import type { Metadata } from "next";
import { TrackOrderClient } from "@/components/checkout/TrackOrderClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tra cứu đơn hàng",
  robots: {
    index: false,
    follow: false,
  },
};

export default function TrackOrderPage() {
  return <TrackOrderClient />;
}
