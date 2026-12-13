"use client";

import React, { useState } from "react";
import { Mail } from "lucide-react";
import { subscribeNewsletter, ApiError } from "@/lib/api-client";
import { newsletterSchema } from "@/lib/validators";
import { RevealSection } from "@/components/ui/RevealSection";
import { StatusBanner } from "@/components/ui/StatusBanner";

export function NewsletterSection() {
  const [email, setEmail] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    tone: "success" | "info" | "error";
    text: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldError(null);
    setStatusMessage(null);

    const parsed = newsletterSchema.safeParse({ email });
    if (!parsed.success) {
      setFieldError(parsed.error.issues[0]?.message || "Địa chỉ email không hợp lệ");
      return;
    }

    setSubmitting(true);
    try {
      const res = await subscribeNewsletter(parsed.data.email);
      if (res.status === "already_subscribed") {
        setStatusMessage({
          tone: "info",
          text: res.message || "Email này đã đăng ký nhận bản tin trước đó.",
        });
      } else {
        setStatusMessage({
          tone: "success",
          text: res.message || "Đăng ký nhận bản tin thành công!",
        });
        setEmail("");
      }
    } catch (error) {
      const msg =
        error instanceof ApiError
          ? error.message
          : "Không thể đăng ký bản tin lúc này. Vui lòng thử lại sau.";
      setStatusMessage({ tone: "error", text: msg });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <RevealSection
      id="sec-newsletter"
      aria-labelledby="newsletter-heading"
      className="bg-[#FFF8EF] text-[#362720] py-12 sm:py-16 lg:py-24"
    >
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-10">
        <div className="rounded-2xl bg-[#FAF1E4] border-2 border-[#F5D78E] p-6 sm:p-10 text-center shadow-[0_8px_24px_rgba(54,39,32,0.08)]">
          <div className="w-12 h-12 rounded-full bg-[#F5D78E] text-[#362720] flex items-center justify-center mx-auto mb-4">
            <Mail className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <h2
            id="newsletter-heading"
            className="font-display text-3xl sm:text-4xl font-semibold text-[#362720]"
          >
            Nhận bản tin làm đẹp mới nhất
          </h2>
          <p className="text-sm sm:text-base text-[#5F4B41] mt-2 max-w-[48ch] mx-auto leading-relaxed">
            Cập nhật thông tin ra mắt bộ sưu tập, mẹo trang điểm hằng ngày và ưu đãi dành riêng cho bạn.
          </p>

          <form
            onSubmit={handleSubmit}
            noValidate
            className="mt-6 max-w-lg mx-auto flex flex-col sm:flex-row gap-3"
          >
            <div className="flex-1 text-left">
              <label htmlFor="newsletter-email" className="sr-only">
                Địa chỉ email nhận bản tin
              </label>
              <input
                id="newsletter-email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldError) setFieldError(null);
                }}
                placeholder="Nhập email của bạn (VD: nguyenvana@example.com)"
                aria-invalid={Boolean(fieldError)}
                className={`w-full h-12 rounded-lg bg-[#FFFFFF] px-4 text-sm text-[#362720] placeholder:text-[#7A655A] border ${
                  fieldError ? "border-[#A62B2B] bg-[#FCECEC]" : "border-[#D8C3AE]"
                }`}
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="h-12 px-7 rounded-lg bg-[#362720] text-[#FFF8EF] hover:bg-[#4A362C] disabled:opacity-50 text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer"
            >
              {submitting ? "Đang gửi..." : "Đăng ký"}
            </button>
          </form>

          {fieldError ? (
            <p role="alert" className="mt-2.5 text-sm text-[#A62B2B] font-medium">
              {fieldError}
            </p>
          ) : null}

          {statusMessage ? (
            <div className="mt-4 max-w-lg mx-auto text-left">
              <StatusBanner tone={statusMessage.tone} message={statusMessage.text} />
            </div>
          ) : null}
        </div>
      </div>
    </RevealSection>
  );
}
