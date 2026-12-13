"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useSiteConfig } from "@/store/site-config-context";
import { formatVnd } from "@/lib/formatters";

export function AnnouncementBar() {
  const siteConfig = useSiteConfig();
  const threshold = formatVnd(siteConfig.shipping.freeShipThreshold);

  return (
    <div
      id="sec-announcement"
      className="w-full bg-[#F5D78E] text-[#362720] border-b border-[#C98064]/35"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 min-h-[36px] py-1.5 flex items-center justify-center text-center text-xs font-semibold tracking-wide">
        <Link
          href="/policies/shipping"
          className="inline-flex items-center gap-1.5 hover:underline underline-offset-4"
        >
          <span>
            Miễn phí vận chuyển cho đơn từ {threshold} • Giao nhanh toàn quốc
          </span>
          <ArrowRight className="w-3.5 h-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
