import React, { Suspense } from "react";
import type { Metadata } from "next";
import { LoginClient } from "@/components/auth/LoginClient";

export const metadata: Metadata = {
  title: "Đăng nhập",
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-5xl mx-auto px-4 py-14">
          <div className="h-[520px] rounded-2xl bg-[#F3E6D6] animate-pulse" />
        </div>
      }
    >
      <LoginClient />
    </Suspense>
  );
}
