import React from "react";
import Link from "next/link";
import { Check, Sparkles } from "lucide-react";

interface AuthFormShellProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  editorialTitle: string;
  editorialDescription: string;
  highlights: string[];
  children: React.ReactNode;
}

export function AuthFormShell({
  eyebrow,
  title,
  subtitle,
  editorialTitle,
  editorialDescription,
  highlights,
  children,
}: AuthFormShellProps) {
  return (
    <div className="bg-[#FFF8EF] text-[#362720] py-10 sm:py-14 lg:py-16 px-4 sm:px-6 lg:px-10">
      <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 rounded-2xl overflow-hidden border border-[#E8D9C8] shadow-[0_8px_24px_rgba(54,39,32,0.08)] bg-[#FFFFFF]">
        {/* Editorial Brand Panel (Bottom on Mobile, Left on Desktop) */}
        <aside className="order-2 lg:order-1 lg:col-span-5 bg-[#F5B8A6] text-[#362720] p-7 sm:p-10 flex flex-col justify-between gap-8">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5D78E] text-[#362720] border border-[#C98064]/40 px-3 py-1 text-xs font-semibold tracking-wide">
              <Sparkles className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
              <span>{eyebrow}</span>
            </span>

            <h2 className="font-display text-3xl sm:text-4xl font-bold leading-tight text-[#362720]">
              {editorialTitle}
            </h2>

            <p className="text-sm sm:text-base text-[#362720]/90 leading-relaxed max-w-[42ch]">
              {editorialDescription}
            </p>

            <ul className="space-y-3 pt-2">
              {highlights.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm font-medium">
                  <span className="w-5 h-5 rounded-full bg-[#362720] text-[#FFF8EF] flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3 h-3" strokeWidth={2.5} aria-hidden="true" />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-5 border-t border-[#362720]/20 text-xs text-[#362720]/85 space-y-1.5">
            <p className="font-semibold">Bạn muốn mua nhanh không cần tài khoản?</p>
            <Link
              href="/products"
              className="inline-flex items-center font-semibold text-[#362720] underline underline-offset-4 hover:text-[#9A5138]"
            >
              Tiếp tục mua sắm với Guest Checkout →
            </Link>
          </div>
        </aside>

        {/* Form Card Panel (Top on Mobile, Right on Desktop) */}
        <section className="order-1 lg:order-2 lg:col-span-7 bg-[#FFFFFF] p-6 sm:p-10 lg:p-12">
          <div className="max-w-md mx-auto">
            <div className="mb-7">
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#362720]">
                {title}
              </h1>
              <p className="mt-2 text-sm text-[#5F4B41] leading-relaxed">{subtitle}</p>
            </div>
            {children}
          </div>
        </section>
      </div>
    </div>
  );
}
