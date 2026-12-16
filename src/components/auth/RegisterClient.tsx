"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, UserPlus } from "lucide-react";
import { ApiError } from "@/lib/api-client";
import { registerFormSchema, sanitizeInternalRedirect } from "@/lib/validators";
import { useAuth } from "@/components/auth/AuthProvider";
import { StatusBanner } from "@/components/ui/StatusBanner";
import { AuthFormShell } from "@/components/auth/AuthFormShell";

export function RegisterClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { register } = useAuth();

  const rawRedirect = searchParams.get("redirect");
  const redirectTarget = sanitizeInternalRedirect(rawRedirect, "/");
  const loginHref = rawRedirect
    ? `/login?redirect=${encodeURIComponent(redirectTarget)}`
    : "/login";

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    setFieldErrors({});
    setSubmitError(null);

    const parsed = registerFormSchema.safeParse({
      fullName,
      email,
      phone,
      password,
      confirmPassword,
    });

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
      await register({
        fullName: parsed.data.fullName,
        email: parsed.data.email,
        phone: parsed.data.phone,
        password: parsed.data.password,
        confirmPassword: parsed.data.confirmPassword,
      });
      router.push(redirectTarget);
      router.refresh();
    } catch (err) {
      setSubmitError(
        err instanceof ApiError
          ? err.message
          : "Không thể đăng ký tài khoản lúc này. Vui lòng thử lại."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthFormShell
      eyebrow="TÀI KHOẢN MỚI"
      title="Đăng ký thành viên"
      subtitle="Tạo tài khoản LEMONADE. để lưu sản phẩm yêu thích, nhận thông báo đơn hàng và hưởng ưu đãi thành viên."
      editorialTitle="A little glow, a lot of you."
      editorialDescription="Đăng ký miễn phí chỉ trong 30 giây. Thông tin phiên đăng nhập được bảo vệ qua cookie HttpOnly phía máy chủ."
      highlights={[
        "Đặt hàng nhanh chóng với địa chỉ giao hàng đã lưu",
        "Lưu danh sách yêu thích & xem lại lịch sử đơn hàng",
        "Nhận mã giảm giá dành riêng cho đơn đầu tiên",
      ]}
    >
      {submitError ? (
        <StatusBanner tone="error" message={submitError} className="mb-5" />
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label htmlFor="register-fullName" className="block text-sm font-semibold mb-1.5">
            Họ và tên <span className="text-[#A62B2B]">*</span>
          </label>
          <input
            id="register-fullName"
            type="text"
            autoComplete="name"
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value);
              if (fieldErrors.fullName) setFieldErrors((f) => ({ ...f, fullName: "" }));
              if (submitError) setSubmitError(null);
            }}
            placeholder="Nguyễn Minh Anh"
            className={`w-full h-12 rounded-lg px-3.5 text-sm border text-[#362720] placeholder:text-[#7A655A] ${
              fieldErrors.fullName
                ? "border-[#A62B2B] bg-[#FCECEC]"
                : "border-[#D8C3AE] bg-[#FFFFFF]"
            }`}
          />
          {fieldErrors.fullName ? (
            <p role="alert" className="mt-1 text-xs text-[#A62B2B] font-medium">
              {fieldErrors.fullName}
            </p>
          ) : null}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="register-email" className="block text-sm font-semibold mb-1.5">
              Email <span className="text-[#A62B2B]">*</span>
            </label>
            <input
              id="register-email"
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
            <label htmlFor="register-phone" className="block text-sm font-semibold mb-1.5">
              Số điện thoại (tùy chọn)
            </label>
            <input
              id="register-phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                if (fieldErrors.phone) setFieldErrors((f) => ({ ...f, phone: "" }));
              }}
              placeholder="0912345678"
              className={`w-full h-12 rounded-lg px-3.5 text-sm border text-[#362720] placeholder:text-[#7A655A] ${
                fieldErrors.phone
                  ? "border-[#A62B2B] bg-[#FCECEC]"
                  : "border-[#D8C3AE] bg-[#FFFFFF]"
              }`}
            />
            {fieldErrors.phone ? (
              <p role="alert" className="mt-1 text-xs text-[#A62B2B] font-medium">
                {fieldErrors.phone}
              </p>
            ) : null}
          </div>
        </div>

        <div>
          <label htmlFor="register-password" className="block text-sm font-semibold mb-1.5">
            Mật khẩu (tối thiểu 8 ký tự) <span className="text-[#A62B2B]">*</span>
          </label>
          <div className="relative">
            <input
              id="register-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) setFieldErrors((f) => ({ ...f, password: "" }));
              }}
              placeholder="Ít nhất 8 ký tự"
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

        <div>
          <label
            htmlFor="register-confirmPassword"
            className="block text-sm font-semibold mb-1.5"
          >
            Xác nhận mật khẩu <span className="text-[#A62B2B]">*</span>
          </label>
          <div className="relative">
            <input
              id="register-confirmPassword"
              type={showConfirmPassword ? "text" : "password"}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (fieldErrors.confirmPassword) {
                  setFieldErrors((f) => ({ ...f, confirmPassword: "" }));
                }
              }}
              placeholder="Nhập lại mật khẩu"
              className={`w-full h-12 rounded-lg pl-3.5 pr-12 text-sm border text-[#362720] placeholder:text-[#7A655A] ${
                fieldErrors.confirmPassword
                  ? "border-[#A62B2B] bg-[#FCECEC]"
                  : "border-[#D8C3AE] bg-[#FFFFFF]"
              }`}
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              aria-label={showConfirmPassword ? "Ẩn xác nhận mật khẩu" : "Hiện xác nhận mật khẩu"}
              aria-pressed={showConfirmPassword}
              className="absolute right-0.5 top-0.5 w-11 h-11 rounded-lg flex items-center justify-center text-[#5F4B41] hover:text-[#362720] hover:bg-[#FAF1E4] cursor-pointer"
            >
              {showConfirmPassword ? (
                <EyeOff className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Eye className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              )}
            </button>
          </div>
          {fieldErrors.confirmPassword ? (
            <p role="alert" className="mt-1 text-xs text-[#A62B2B] font-medium">
              {fieldErrors.confirmPassword}
            </p>
          ) : null}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full min-h-[48px] rounded-lg bg-[#362720] text-[#FFF8EF] hover:bg-[#4A362C] disabled:opacity-50 text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <UserPlus className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          <span>{submitting ? "Đang tạo tài khoản..." : "Tạo tài khoản"}</span>
        </button>
      </form>

      <div className="mt-6 pt-5 border-t border-[#E8D9C8] text-center text-sm text-[#5F4B41]">
        Đã có tài khoản?{" "}
        <Link
          href={loginHref}
          className="font-semibold text-[#9A5138] hover:text-[#362720] underline underline-offset-4"
        >
          Đăng nhập
        </Link>
      </div>
    </AuthFormShell>
  );
}
