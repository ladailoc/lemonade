import React, { Suspense } from "react";
import type { Metadata } from "next";
import { RegisterClient } from "@/components/auth/RegisterClient";

export const metadata: Metadata = {
  title: "Đăng ký tài khoản",
  robots: { index: false, follow: false },
};

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-5xl mx-auto px-4 py-14">
          <div className="h-[580px] rounded-2xl bg-[#F3E6D6] animate-pulse" />
        </div>
      }
    >
      <RegisterClient />
    </Suspense>
  );
}
