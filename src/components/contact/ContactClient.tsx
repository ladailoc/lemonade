"use client";

import React, { useState } from "react";
import { Mail, Phone, Send, Users } from "lucide-react";
import { useSiteConfig } from "@/store/site-config-context";
import { ApiError, submitContact } from "@/lib/api-client";
import { contactFormSchema } from "@/lib/validators";
import { StatusBanner } from "@/components/ui/StatusBanner";

export function ContactClient() {
  const siteConfig = useSiteConfig();
  const { groupInfo } = siteConfig;

  const [fullName, setFullName] = useState("");
  const [contactInfo, setContactInfo] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    setResult(null);

    const parsed = contactFormSchema.safeParse({
      fullName,
      contactInfo,
      subject,
      message,
    });

    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || "form");
        if (!errs[key]) errs[key] = issue.message;
      }
      setFieldErrors(errs);
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitContact(parsed.data);
      setResult({
        tone: "success",
        text: res.message || "Cảm ơn bạn đã liên hệ LEMONADE. Chúng tôi sẽ phản hồi sớm nhất.",
      });
      setFullName("");
      setContactInfo("");
      setSubject("");
      setMessage("");
    } catch (err) {
      setResult({
        tone: "error",
        text:
          err instanceof ApiError
            ? err.message
            : "Không thể gửi tin nhắn lúc này. Vui lòng thử lại sau.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#FFF8EF] text-[#362720] py-12 sm:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#9A5138] mb-2">
            Hỗ trợ &amp; Kết nối
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#362720]">
            Liên hệ LEMONADE.
          </h1>
          <p className="text-base text-[#5F4B41] mt-2 leading-relaxed">
            Gửi thắc mắc về sản phẩm, đơn hàng hoặc góp ý cho đồ án Thương mại điện tử của {groupInfo.groupName}.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left 5 Cols: Nhóm 4 Info */}
          <div className="lg:col-span-5 rounded-2xl bg-[#FAF1E4] border border-[#E8D9C8] p-6 sm:p-8 space-y-5">
            <h2 className="font-display text-2xl font-semibold text-[#362720]">
              Thông tin liên hệ ({groupInfo.groupName})
            </h2>

            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <Users className="w-5 h-5 text-[#9A5138] shrink-0 mt-0.5" strokeWidth={1.75} aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#362720]">
                    {groupInfo.groupName} — Môn {groupInfo.course}
                  </p>
                  <p className="text-[#5F4B41]">Giảng viên hướng dẫn: {groupInfo.lecturer}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-[#9A5138] shrink-0 mt-0.5" strokeWidth={1.75} aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#362720]">Email</p>
                  <a
                    href={`mailto:${groupInfo.email}`}
                    className="text-[#9A5138] hover:underline break-anywhere"
                  >
                    {groupInfo.email}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-[#9A5138] shrink-0 mt-0.5" strokeWidth={1.75} aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#362720]">Điện thoại</p>
                  <a href={`tel:${groupInfo.phone}`} className="text-[#9A5138] hover:underline tabular-nums">
                    {groupInfo.phone}
                  </a>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[#E8D9C8] text-xs text-[#5F4B41] leading-relaxed">
              {groupInfo.disclaimer}
            </div>
          </div>

          {/* Right 7 Cols: Contact Form */}
          <form
            onSubmit={handleSubmit}
            noValidate
            className="lg:col-span-7 rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] p-6 sm:p-8 space-y-4 shadow-[0_2px_8px_rgba(54,39,32,0.06)]"
          >
            <h2 className="font-display text-2xl font-semibold text-[#362720]">
              Gửi tin nhắn cho chúng tôi
            </h2>

            {result ? <StatusBanner tone={result.tone} message={result.text} /> : null}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="contact-fullName" className="block text-sm font-semibold mb-1.5">
                  Họ và tên <span className="text-[#A62B2B]">*</span>
                </label>
                <input
                  id="contact-fullName"
                  type="text"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    if (fieldErrors.fullName) setFieldErrors((f) => ({ ...f, fullName: "" }));
                  }}
                  placeholder="Nguyễn Văn A"
                  className={`w-full h-12 rounded-lg px-3.5 text-sm border ${
                    fieldErrors.fullName ? "border-[#A62B2B] bg-[#FCECEC]" : "border-[#D8C3AE]"
                  }`}
                />
                {fieldErrors.fullName ? (
                  <p role="alert" className="mt-1 text-xs text-[#A62B2B] font-medium">
                    {fieldErrors.fullName}
                  </p>
                ) : null}
              </div>

              <div>
                <label htmlFor="contact-contactInfo" className="block text-sm font-semibold mb-1.5">
                  Email hoặc Số điện thoại <span className="text-[#A62B2B]">*</span>
                </label>
                <input
                  id="contact-contactInfo"
                  type="text"
                  value={contactInfo}
                  onChange={(e) => {
                    setContactInfo(e.target.value);
                    if (fieldErrors.contactInfo) setFieldErrors((f) => ({ ...f, contactInfo: "" }));
                  }}
                  placeholder="nguyenvana@example.com hoặc 0912345678"
                  className={`w-full h-12 rounded-lg px-3.5 text-sm border ${
                    fieldErrors.contactInfo ? "border-[#A62B2B] bg-[#FCECEC]" : "border-[#D8C3AE]"
                  }`}
                />
                {fieldErrors.contactInfo ? (
                  <p role="alert" className="mt-1 text-xs text-[#A62B2B] font-medium">
                    {fieldErrors.contactInfo}
                  </p>
                ) : null}
              </div>
            </div>

            <div>
              <label htmlFor="contact-subject" className="block text-sm font-semibold mb-1.5">
                Tiêu đề <span className="text-[#A62B2B]">*</span>
              </label>
              <input
                id="contact-subject"
                type="text"
                value={subject}
                onChange={(e) => {
                  setSubject(e.target.value);
                  if (fieldErrors.subject) setFieldErrors((f) => ({ ...f, subject: "" }));
                }}
                placeholder="VD: Tư vấn chọn màu son hoặc Hỗ trợ đơn hàng"
                className={`w-full h-12 rounded-lg px-3.5 text-sm border ${
                  fieldErrors.subject ? "border-[#A62B2B] bg-[#FCECEC]" : "border-[#D8C3AE]"
                }`}
              />
              {fieldErrors.subject ? (
                <p role="alert" className="mt-1 text-xs text-[#A62B2B] font-medium">
                  {fieldErrors.subject}
                </p>
              ) : null}
            </div>

            <div>
              <label htmlFor="contact-message" className="block text-sm font-semibold mb-1.5">
                Nội dung tin nhắn <span className="text-[#A62B2B]">*</span>
              </label>
              <textarea
                id="contact-message"
                rows={4}
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  if (fieldErrors.message) setFieldErrors((f) => ({ ...f, message: "" }));
                }}
                placeholder="Nhập nội dung cần hỗ trợ (tối thiểu 10 ký tự)..."
                className={`w-full rounded-lg px-3.5 py-2.5 text-sm border ${
                  fieldErrors.message ? "border-[#A62B2B] bg-[#FCECEC]" : "border-[#D8C3AE]"
                }`}
              />
              {fieldErrors.message ? (
                <p role="alert" className="mt-1 text-xs text-[#A62B2B] font-medium">
                  {fieldErrors.message}
                </p>
              ) : null}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="min-h-[48px] px-7 rounded-lg bg-[#362720] text-[#FFF8EF] hover:bg-[#4A362C] disabled:opacity-50 text-sm sm:text-base font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Send className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              <span>{submitting ? "Đang gửi..." : "Gửi tin nhắn"}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
