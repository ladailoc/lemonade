"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, LogOut, Save, UserCheck } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import {
  ApiError,
  changePasswordAuth,
  updateAccountProfile,
} from "@/lib/api-client";
import { accountProfileSchema, changePasswordSchema } from "@/lib/validators";
import { StatusBanner } from "@/components/ui/StatusBanner";
import { AccountShell } from "@/components/account/AccountShell";

export function AccountProfileClient() {
  const router = useRouter();
  const { user, refreshUser, logout } = useAuth();

  // Profile form state
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [profileErrors, setProfileErrors] = useState<Record<string, string>>({});
  const [profileStatus, setProfileStatus] = useState<{
    tone: "success" | "error";
    message: string;
  } | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  // Password form state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [passwordErrors, setPasswordErrors] = useState<Record<string, string>>({});
  const [passwordStatus, setPasswordStatus] = useState<{
    tone: "success" | "error";
    message: string;
  } | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);
  const [loggingOutAll, setLoggingOutAll] = useState(false);

  useEffect(() => {
    if (user) {
      setFullName(user.fullName || "");
      setPhone(user.phone || "");
    }
  }, [user]);

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingProfile) return;

    setProfileErrors({});
    setProfileStatus(null);

    const parsed = accountProfileSchema.safeParse({ fullName, phone });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || "form");
        if (!next[key]) next[key] = issue.message;
      }
      setProfileErrors(next);
      return;
    }

    setSavingProfile(true);
    try {
      const res = await updateAccountProfile({
        fullName: parsed.data.fullName,
        phone: parsed.data.phone,
      });
      await refreshUser();
      setFullName(res.user.fullName);
      setPhone(res.user.phone || "");
      setProfileStatus({
        tone: "success",
        message: "Đã cập nhật thông tin hồ sơ thành công.",
      });
    } catch (err) {
      setProfileStatus({
        tone: "error",
        message:
          err instanceof ApiError
            ? err.message
            : "Không thể cập nhật hồ sơ lúc này. Vui lòng thử lại.",
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingPassword) return;

    setPasswordErrors({});
    setPasswordStatus(null);

    const parsed = changePasswordSchema.safeParse({
      currentPassword,
      newPassword,
      confirmNewPassword,
    });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || "form");
        if (!next[key]) next[key] = issue.message;
      }
      setPasswordErrors(next);
      return;
    }

    setSavingPassword(true);
    try {
      const res = await changePasswordAuth(parsed.data);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
      if (res.requiresReLogin) {
        await refreshUser();
        router.push("/login?redirect=%2Faccount");
        return;
      }
      setPasswordStatus({
        tone: "success",
        message:
          res.message ||
          "Đổi mật khẩu thành công. Các phiên đăng nhập cũ trên thiết bị khác đã được thu hồi.",
      });
    } catch (err) {
      setPasswordStatus({
        tone: "error",
        message:
          err instanceof ApiError
            ? err.message
            : "Không thể đổi mật khẩu lúc này. Vui lòng thử lại.",
      });
    } finally {
      setSavingPassword(false);
    }
  };

  const handleLogoutAllDevices = async () => {
    if (loggingOutAll) return;
    setLoggingOutAll(true);
    try {
      await logout(true);
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOutAll(false);
    }
  };

  return (
    <AccountShell
      title="Hồ sơ & Bảo mật"
      subtitle="Quản lý thông tin cá nhân, số điện thoại liên hệ và bảo mật tài khoản."
    >
      <div className="space-y-6">
        {/* Profile Form Card */}
        <section
          aria-labelledby="profile-form-heading"
          className="rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] p-5 sm:p-7 shadow-[0_2px_8px_rgba(54,39,32,0.06)]"
        >
          <div className="flex items-center gap-2.5 mb-5">
            <UserCheck className="w-5 h-5 text-[#9A5138]" strokeWidth={1.75} aria-hidden="true" />
            <h2
              id="profile-form-heading"
              className="font-display text-2xl font-semibold text-[#362720]"
            >
              Thông tin tài khoản
            </h2>
          </div>

          {profileStatus ? (
            <StatusBanner
              tone={profileStatus.tone}
              message={profileStatus.message}
              className="mb-5"
            />
          ) : null}

          <form onSubmit={handleProfileSubmit} noValidate className="space-y-4 max-w-xl">
            <div>
              <label htmlFor="profile-email" className="block text-sm font-semibold mb-1.5">
                Email đăng nhập
              </label>
              <input
                id="profile-email"
                type="email"
                readOnly
                disabled
                value={user?.email || ""}
                className="w-full h-11 rounded-lg px-3.5 text-sm border border-[#E8D9C8] bg-[#FAF1E4] text-[#5F4B41] cursor-not-allowed"
              />
            </div>

            <div>
              <label htmlFor="profile-fullName" className="block text-sm font-semibold mb-1.5">
                Họ và tên <span className="text-[#A62B2B]">*</span>
              </label>
              <input
                id="profile-fullName"
                type="text"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (profileErrors.fullName) {
                    setProfileErrors((prev) => ({ ...prev, fullName: "" }));
                  }
                }}
                placeholder="Nguyễn Văn A"
                className={`w-full h-11 rounded-lg px-3.5 text-sm border ${
                  profileErrors.fullName
                    ? "border-[#A62B2B] bg-[#FCECEC]"
                    : "border-[#D8C3AE] bg-[#FFFFFF]"
                }`}
              />
              {profileErrors.fullName ? (
                <p role="alert" className="mt-1 text-xs text-[#A62B2B] font-medium">
                  {profileErrors.fullName}
                </p>
              ) : null}
            </div>

            <div>
              <label htmlFor="profile-phone" className="block text-sm font-semibold mb-1.5">
                Số điện thoại
              </label>
              <input
                id="profile-phone"
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  if (profileErrors.phone) {
                    setProfileErrors((prev) => ({ ...prev, phone: "" }));
                  }
                }}
                placeholder="0912345678 hoặc +84 912 345 678"
                className={`w-full h-11 rounded-lg px-3.5 text-sm border ${
                  profileErrors.phone
                    ? "border-[#A62B2B] bg-[#FCECEC]"
                    : "border-[#D8C3AE] bg-[#FFFFFF]"
                }`}
              />
              {profileErrors.phone ? (
                <p role="alert" className="mt-1 text-xs text-[#A62B2B] font-medium">
                  {profileErrors.phone}
                </p>
              ) : (
                <p className="mt-1 text-xs text-[#5F4B41]">
                  Dùng để tự động điền nhanh thông tin khi đặt hàng.
                </p>
              )}
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={savingProfile}
                className="min-h-[44px] px-6 rounded-lg bg-[#362720] text-[#FFF8EF] hover:bg-[#4A362C] disabled:opacity-50 text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Save className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                <span>{savingProfile ? "Đang lưu..." : "Lưu thay đổi"}</span>
              </button>
            </div>
          </form>
        </section>

        {/* Change Password Card */}
        <section
          aria-labelledby="password-form-heading"
          className="rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] p-5 sm:p-7 shadow-[0_2px_8px_rgba(54,39,32,0.06)]"
        >
          <div className="flex items-center gap-2.5 mb-2">
            <KeyRound className="w-5 h-5 text-[#9A5138]" strokeWidth={1.75} aria-hidden="true" />
            <h2
              id="password-form-heading"
              className="font-display text-2xl font-semibold text-[#362720]"
            >
              Đổi mật khẩu
            </h2>
          </div>
          <p className="text-sm text-[#5F4B41] mb-5">
            Khi đổi mật khẩu, mọi phiên đăng nhập cũ trên các thiết bị khác sẽ tự động bị thu hồi để bảo vệ tài khoản.
          </p>

          {passwordStatus ? (
            <StatusBanner
              tone={passwordStatus.tone}
              message={passwordStatus.message}
              className="mb-5"
            />
          ) : null}

          <form onSubmit={handlePasswordSubmit} noValidate className="space-y-4 max-w-xl">
            <div>
              <label
                htmlFor="profile-currentPassword"
                className="block text-sm font-semibold mb-1.5"
              >
                Mật khẩu hiện tại <span className="text-[#A62B2B]">*</span>
              </label>
              <input
                id="profile-currentPassword"
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => {
                  setCurrentPassword(e.target.value);
                  if (passwordErrors.currentPassword) {
                    setPasswordErrors((prev) => ({ ...prev, currentPassword: "" }));
                  }
                }}
                className={`w-full h-11 rounded-lg px-3.5 text-sm border ${
                  passwordErrors.currentPassword
                    ? "border-[#A62B2B] bg-[#FCECEC]"
                    : "border-[#D8C3AE] bg-[#FFFFFF]"
                }`}
              />
              {passwordErrors.currentPassword ? (
                <p role="alert" className="mt-1 text-xs text-[#A62B2B] font-medium">
                  {passwordErrors.currentPassword}
                </p>
              ) : null}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="profile-newPassword"
                  className="block text-sm font-semibold mb-1.5"
                >
                  Mật khẩu mới <span className="text-[#A62B2B]">*</span>
                </label>
                <input
                  id="profile-newPassword"
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    if (passwordErrors.newPassword) {
                      setPasswordErrors((prev) => ({ ...prev, newPassword: "" }));
                    }
                  }}
                  placeholder="Tối thiểu 8 ký tự"
                  className={`w-full h-11 rounded-lg px-3.5 text-sm border ${
                    passwordErrors.newPassword
                      ? "border-[#A62B2B] bg-[#FCECEC]"
                      : "border-[#D8C3AE] bg-[#FFFFFF]"
                  }`}
                />
                {passwordErrors.newPassword ? (
                  <p role="alert" className="mt-1 text-xs text-[#A62B2B] font-medium">
                    {passwordErrors.newPassword}
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor="profile-confirmNewPassword"
                  className="block text-sm font-semibold mb-1.5"
                >
                  Xác nhận mật khẩu mới <span className="text-[#A62B2B]">*</span>
                </label>
                <input
                  id="profile-confirmNewPassword"
                  type="password"
                  autoComplete="new-password"
                  value={confirmNewPassword}
                  onChange={(e) => {
                    setConfirmNewPassword(e.target.value);
                    if (passwordErrors.confirmNewPassword) {
                      setPasswordErrors((prev) => ({ ...prev, confirmNewPassword: "" }));
                    }
                  }}
                  className={`w-full h-11 rounded-lg px-3.5 text-sm border ${
                    passwordErrors.confirmNewPassword
                      ? "border-[#A62B2B] bg-[#FCECEC]"
                      : "border-[#D8C3AE] bg-[#FFFFFF]"
                  }`}
                />
                {passwordErrors.confirmNewPassword ? (
                  <p role="alert" className="mt-1 text-xs text-[#A62B2B] font-medium">
                    {passwordErrors.confirmNewPassword}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={savingPassword}
                className="min-h-[44px] px-6 rounded-lg bg-[#F5D78E] text-[#362720] border border-[#C98064] hover:bg-[#EFC96E] disabled:opacity-50 text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <span>{savingPassword ? "Đang cập nhật..." : "Đổi mật khẩu"}</span>
              </button>

              <button
                type="button"
                disabled={loggingOutAll}
                onClick={handleLogoutAllDevices}
                className="min-h-[44px] px-5 rounded-lg border border-[#A62B2B] text-[#A62B2B] hover:bg-[#FCECEC] disabled:opacity-50 text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                <span>
                  {loggingOutAll ? "Đang đăng xuất..." : "Đăng xuất khỏi mọi thiết bị"}
                </span>
              </button>
            </div>
          </form>
        </section>
      </div>
    </AccountShell>
  );
}
