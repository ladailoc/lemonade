"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, LogIn } from "lucide-react";
import { ApiError } from "@/lib/api-client";
import { loginFormSchema, sanitizeInternalRedirect } from "@/lib/validators";
import { useAuth } from "@/components/auth/AuthProvider";
import { StatusBanner } from "@/components/ui/StatusBanner";
import { AuthFormShell } from "@/components/auth/AuthFormShell";

export function LoginClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();

  const rawRedirect = searchParams.get("redirect");
  const redirectTarget = sanitizeInternalRedirect(rawRedirect, "/");
  const registerHref = rawRedirect
    ? `/register?redirect=${encodeURIComponent(redirectTarget)}`
    : "/register";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    setFieldErrors({});
    setSubmitError(null);

    const parsed = loginFormSchema.safeParse({ email, password });
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || "form");
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      await login(parsed.data.email, parsed.data.password);
      router.push(redirectTarget);
      router.refresh();
    } catch (err) {
      setSubmitError(
        err instanceof ApiError
          ? err.message
          : "Không thể đăng nhập lúc này. Vui lòng thử lại."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthFormShell
      eyebrow="LEMONADE. MEMBER"
      title="Đăng nhập"
      subtitle="Chào mừng bạn quay lại LEMONADE. Đăng nhập để theo dõi đơn hàng và sử dụng sổ địa chỉ nhanh."
      editorialTitle="YOUR EVERYDAY BEAUTY"
      editorialDescription="A little glow, a lot of you. Trải nghiệm mua sắm mỹ phẩm nhẹ nhàng với tài khoản thành viên đồng bộ trên mọi thiết bị."
      highlights={[
        "Theo dõi lịch sử & tiến trình đơn hàng chi tiết",
        "Lưu sổ địa chỉ nhận hàng cho lần thanh toán tiếp theo",
        "Áp dụng các mã ưu đãi dành riêng cho thành viên",
      ]}
    >
      {submitError ? (
        <StatusBanner tone="error" message={submitError} className="mb-5" />
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label htmlFor="login-email" className="block text-sm font-semibold mb-1.5">
            Email <span className="text-[#A62B2B]">*</span>
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (fieldErrors.email) setFieldErrors((f) => ({ ...f, email: "" }));
              if (submitError) setSubmitError(null);
            }}
            placeholder="ban@example.com"
            className={`w-full h-12 rounded-lg px-3.5 text-sm border text-[#362720] placeholder:text-[#7A655A] ${
              fieldErrors.email
                ? "border-[#A62B2B] bg-[#FCECEC]"
                : "border-[#D8C3AE] bg-[#FFFFFF]"
            }`}
          />
          {fieldErrors.email ? (
            <p role="alert" className="mt-1 text-xs text-[#A62B2B] font-medium">
              {fieldErrors.email}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="login-password" className="block text-sm font-semibold mb-1.5">
            Mật khẩu <span className="text-[#A62B2B]">*</span>
          </label>
          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) setFieldErrors((f) => ({ ...f, password: "" }));
                if (submitError) setSubmitError(null);
              }}
              placeholder="Nhập mật khẩu của bạn"
              className={`w-full h-12 rounded-lg pl-3.5 pr-12 text-sm border text-[#362720] placeholder:text-[#7A655A] ${
                fieldErrors.password
                  ? "border-[#A62B2B] bg-[#FCECEC]"
                  : "border-[#D8C3AE] bg-[#FFFFFF]"
              }`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              aria-pressed={showPassword}
              className="absolute right-0.5 top-0.5 w-11 h-11 rounded-lg flex items-center justify-center text-[#5F4B41] hover:text-[#362720] hover:bg-[#FAF1E4] cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Eye className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              )}
            </button>
          </div>
          {fieldErrors.password ? (
            <p role="alert" className="mt-1 text-xs text-[#A62B2B] font-medium">
              {fieldErrors.password}
            </p>
          ) : null}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full min-h-[48px] rounded-lg bg-[#362720] text-[#FFF8EF] hover:bg-[#4A362C] disabled:opacity-50 text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <LogIn className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          <span>{submitting ? "Đang đăng nhập..." : "Đăng nhập"}</span>
        </button>
      </form>

      <div className="mt-6 pt-5 border-t border-[#E8D9C8] text-center text-sm text-[#5F4B41]">
        Chưa có tài khoản LEMONADE.?{" "}
        <Link
          href={registerHref}
          className="font-semibold text-[#9A5138] hover:text-[#362720] underline underline-offset-4"
        >
          Đăng ký ngay
        </Link>
      </div>
    </AuthFormShell>
  );
}
