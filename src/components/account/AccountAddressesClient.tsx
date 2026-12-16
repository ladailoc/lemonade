"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Edit3,
  MapPin,
  Plus,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useSiteConfig } from "@/store/site-config-context";
import { useUiOverlay } from "@/store/ui-overlay-context";
import {
  ApiError,
  createAccountAddress,
  deleteAccountAddress,
  fetchAccountAddresses,
  setDefaultAccountAddress,
  updateAccountAddress,
} from "@/lib/api-client";
import { userAddressSchema } from "@/lib/validators";
import type { AddressLabel, UserAddress } from "@/types/api";
import { AccountShell } from "@/components/account/AccountShell";
import { ColdStartNotice, StatusBanner } from "@/components/ui/StatusBanner";

const ADDRESS_LABELS: AddressLabel[] = ["Nhà riêng", "Văn phòng", "Khác"];

const COMMON_PROVINCES = [
  "TP. Hồ Chí Minh",
  "Hà Nội",
  "Đà Nẵng",
  "Cần Thơ",
  "Hải Phòng",
  "Bình Dương",
  "Đồng Nai",
  "Khánh Hòa",
  "Thừa Thiên Huế",
  "Lâm Đồng",
];

export function AccountAddressesClient() {
  const { user, isLoading: authLoading } = useAuth();
  const siteConfig = useSiteConfig();
  const { setOverlayOpen } = useUiOverlay();

  const [addresses, setAddresses] = useState<UserAddress[]>([]);
  const [maxAddresses, setMaxAddresses] = useState<number>(
    siteConfig.limits.maxUserAddresses ?? 10
  );
  const [loading, setLoading] = useState(true);
  const [isSlow, setIsSlow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionStatus, setActionStatus] = useState<{
    tone: "success" | "error";
    message: string;
  } | null>(null);

  // Add/Edit Modal State
  const [formOpen, setFormOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<UserAddress | null>(null);
  const [label, setLabel] = useState<string>("Nhà riêng");
  const [recipientName, setRecipientName] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("");
  const [province, setProvince] = useState("TP. Hồ Chí Minh");
  const [addressDetail, setAddressDetail] = useState("");
  const [isDefault, setIsDefault] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<UserAddress | null>(null);
  const [deleting, setDeleting] = useState(false);

  const nameInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setOverlayOpen("address-form-modal", formOpen || Boolean(deleteTarget));
    return () => setOverlayOpen("address-form-modal", false);
  }, [formOpen, deleteTarget, setOverlayOpen]);

  useEffect(() => {
    if (!formOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    nameInputRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saving) {
        setFormOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [formOpen, saving]);

  const loadAddresses = useCallback(async () => {
    if (authLoading || !user) return;
    setLoading(true);
    setError(null);
    setIsSlow(false);

    try {
      const res = await fetchAccountAddresses(() => setIsSlow(true));
      setAddresses(res.items);
      if (typeof res.maxAddresses === "number") {
        setMaxAddresses(res.maxAddresses);
      }
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Không thể tải sổ địa chỉ lúc này."
      );
    } finally {
      setLoading(false);
      setIsSlow(false);
    }
  }, [authLoading, user]);

  useEffect(() => {
    loadAddresses();
  }, [loadAddresses]);

  const openCreateModal = () => {
    setEditingAddress(null);
    setLabel("Nhà riêng");
    setRecipientName(user?.fullName || "");
    setRecipientPhone(user?.phone || "");
    setProvince("TP. Hồ Chí Minh");
    setAddressDetail("");
    setIsDefault(addresses.length === 0);
    setFieldErrors({});
    setFormError(null);
    setFormOpen(true);
  };

  const openEditModal = (addr: UserAddress) => {
    setEditingAddress(addr);
    setLabel(addr.label || "Nhà riêng");
    setRecipientName(addr.recipientName);
    setRecipientPhone(addr.recipientPhone);
    setProvince(addr.province);
    setAddressDetail(addr.addressDetail);
    setIsDefault(addr.isDefault);
    setFieldErrors({});
    setFormError(null);
    setFormOpen(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    setFieldErrors({});
    setFormError(null);

    const parsed = userAddressSchema.safeParse({
      label,
      recipientName,
      recipientPhone,
      province,
      addressDetail,
      isDefault,
    });

    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || "form");
        if (!next[key]) next[key] = issue.message;
      }
      setFieldErrors(next);
      return;
    }

    setSaving(true);
    try {
      if (editingAddress) {
        await updateAccountAddress(editingAddress.id, parsed.data);
        setActionStatus({
          tone: "success",
          message: "Đã cập nhật địa chỉ nhận hàng.",
        });
      } else {
        await createAccountAddress(parsed.data);
        setActionStatus({
          tone: "success",
          message: "Đã thêm địa chỉ mới vào Sổ địa chỉ.",
        });
      }
      setFormOpen(false);
      await loadAddresses();
    } catch (err) {
      setFormError(
        err instanceof ApiError
          ? err.message
          : "Không thể lưu địa chỉ lúc này. Vui lòng thử lại."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSetDefault = async (addr: UserAddress) => {
    if (busyId || addr.isDefault) return;
    setBusyId(addr.id);
    setActionStatus(null);
    try {
      await setDefaultAccountAddress(addr.id);
      setActionStatus({
        tone: "success",
        message: "Đã đặt làm địa chỉ nhận hàng mặc định.",
      });
      await loadAddresses();
    } catch (err) {
      setActionStatus({
        tone: "error",
        message:
          err instanceof ApiError
            ? err.message
            : "Không thể đặt địa chỉ mặc định lúc này.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    setActionStatus(null);
    try {
      await deleteAccountAddress(deleteTarget.id);
      setDeleteTarget(null);
      setActionStatus({
        tone: "success",
        message: "Đã xóa địa chỉ khỏi Sổ địa chỉ.",
      });
      await loadAddresses();
    } catch (err) {
      setActionStatus({
        tone: "error",
        message:
          err instanceof ApiError
            ? err.message
            : "Không thể xóa địa chỉ lúc này.",
      });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const reachedQuota = addresses.length >= maxAddresses;

  return (
    <AccountShell
      title="Sổ địa chỉ nhận hàng"
      subtitle="Lưu sẵn địa chỉ để tự động điền nhanh khi thanh toán đơn hàng mới."
    >
      <div className="space-y-5">
        {/* Quota & Create Header Bar */}
        <div className="rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_2px_8px_rgba(54,39,32,0.06)]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#FAF1E4] border border-[#E8D9C8] flex items-center justify-center shrink-0">
              <MapPin className="w-5 h-5 text-[#9A5138]" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#362720] tabular-nums">
                Đã lưu {addresses.length} / {maxAddresses} địa chỉ
              </p>
              <p className="text-xs text-[#5F4B41]">
                {reachedQuota
                  ? `Bạn đã đạt giới hạn tối đa ${maxAddresses} địa chỉ.`
                  : "Sửa hoặc xóa sổ địa chỉ không ảnh hưởng tới các đơn hàng đã đặt trước đó."}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={reachedQuota}
            onClick={openCreateModal}
            className="min-h-[44px] px-5 rounded-lg bg-[#362720] text-[#FFF8EF] hover:bg-[#4A362C] disabled:opacity-45 disabled:cursor-not-allowed text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
            <span>Thêm địa chỉ mới</span>
          </button>
        </div>

        <ColdStartNotice visible={isSlow} />

        {actionStatus ? (
          <StatusBanner tone={actionStatus.tone} message={actionStatus.message} />
        ) : null}

        {error ? (
          <StatusBanner tone="error" message={error} onRetry={loadAddresses} />
        ) : null}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2].map((idx) => (
              <div
                key={idx}
                className="h-48 rounded-2xl bg-[#F3E6D6] animate-pulse border border-[#E8D9C8]"
              />
            ))}
          </div>
        ) : addresses.length === 0 ? (
          <div className="rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] p-10 text-center flex flex-col items-center">
            <div className="w-14 h-14 rounded-full bg-[#FAF1E4] border border-[#E8D9C8] flex items-center justify-center mb-4">
              <MapPin className="w-6 h-6 text-[#9A5138]" strokeWidth={1.5} aria-hidden="true" />
            </div>
            <h2 className="font-display text-2xl font-semibold text-[#362720]">
              Sổ địa chỉ hiện đang trống
            </h2>
            <p className="text-sm text-[#5F4B41] mt-1.5 max-w-[44ch]">
              Thêm địa chỉ nhận hàng để trải nghiệm thanh toán nhanh hơn ở các lần mua sắm tiếp theo.
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="mt-5 min-h-[44px] px-6 rounded-lg bg-[#362720] text-[#FFF8EF] hover:bg-[#4A362C] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
              <span>Thêm địa chỉ đầu tiên</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {addresses.map((addr) => (
              <article
                key={addr.id}
                className={`rounded-2xl bg-[#FFFFFF] p-5 flex flex-col justify-between gap-4 shadow-[0_2px_8px_rgba(54,39,32,0.06)] ${
                  addr.isDefault
                    ? "border-2 border-[#C98064]"
                    : "border border-[#E8D9C8]"
                }`}
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[#FAF1E4] border border-[#E8D9C8] px-3 py-0.5 text-xs font-semibold text-[#362720]">
                        {addr.label || "Nhà riêng"}
                      </span>
                      {addr.isDefault ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#F5D78E] border border-[#C98064]/50 px-3 py-0.5 text-xs font-semibold text-[#362720]">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Mặc định</span>
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div className="pt-1">
                    <p className="text-base font-semibold text-[#362720]">
                      {addr.recipientName}
                    </p>
                    <p className="text-sm text-[#5F4B41] tabular-nums mt-0.5">
                      {addr.recipientPhone}
                    </p>
                    <p className="text-sm text-[#362720] mt-1.5 leading-relaxed break-anywhere">
                      {addr.addressDetail}, {addr.province}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#E8D9C8] flex flex-wrap items-center gap-2">
                  {!addr.isDefault ? (
                    <button
                      type="button"
                      disabled={busyId === addr.id}
                      onClick={() => handleSetDefault(addr)}
                      className="min-h-[44px] px-3.5 rounded-lg bg-[#F5D78E] text-[#362720] border border-[#C98064] hover:bg-[#EFC96E] disabled:opacity-50 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Star className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                      <span>
                        {busyId === addr.id ? "Đang lưu..." : "Đặt mặc định"}
                      </span>
                    </button>
                  ) : null}

                  <button
                    type="button"
                    onClick={() => openEditModal(addr)}
                    className="min-h-[44px] px-3.5 rounded-lg border border-[#D8C3AE] text-[#362720] hover:bg-[#FAF1E4] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                    <span>Sửa</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeleteTarget(addr)}
                    className="min-h-[44px] px-3.5 rounded-lg border border-[#E8ACAC] text-[#A62B2B] hover:bg-[#FCECEC] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                    <span>Xóa</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Address Modal */}
      {formOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#362720]/50"
            aria-hidden="true"
            onClick={() => !saving && setFormOpen(false)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="address-modal-title"
            className="relative z-10 w-full max-w-[540px] max-h-[90vh] overflow-y-auto rounded-2xl bg-[#FFF8EF] text-[#362720] border border-[#E8D9C8] shadow-[0_16px_40px_rgba(54,39,32,0.2)] p-6"
          >
            <div className="flex items-center justify-between gap-3 mb-4">
              <h2
                id="address-modal-title"
                className="font-display text-2xl font-bold text-[#362720]"
              >
                {editingAddress ? "Cập nhật địa chỉ" : "Thêm địa chỉ mới"}
              </h2>
              <button
                type="button"
                disabled={saving}
                onClick={() => setFormOpen(false)}
                aria-label="Đóng biểu mẫu địa chỉ"
                className="w-11 h-11 rounded-lg flex items-center justify-center hover:bg-[#FAF1E4] cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>

            {formError ? (
              <StatusBanner tone="error" message={formError} className="mb-4" />
            ) : null}

            <form onSubmit={handleFormSubmit} noValidate className="space-y-4">
              <div>
                <span className="block text-sm font-semibold mb-1.5">
                  Nhãn địa chỉ
                </span>
                <div className="flex flex-wrap gap-2">
                  {ADDRESS_LABELS.map((item) => {
                    const selected = label === item;
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setLabel(item)}
                        aria-pressed={selected}
                        className={`min-h-[44px] px-4 rounded-full border text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                          selected
                            ? "bg-[#F5D78E] border-[#C98064] text-[#362720]"
                            : "bg-[#FFFFFF] border-[#D8C3AE] text-[#362720] hover:bg-[#FAF1E4]"
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="addr-recipientName"
                    className="block text-sm font-semibold mb-1.5"
                  >
                    Người nhận <span className="text-[#A62B2B]">*</span>
                  </label>
                  <input
                    ref={nameInputRef}
                    id="addr-recipientName"
                    type="text"
                    value={recipientName}
                    onChange={(e) => {
                      setRecipientName(e.target.value);
                      if (fieldErrors.recipientName) {
                        setFieldErrors((f) => ({ ...f, recipientName: "" }));
                      }
                    }}
                    placeholder="Nguyễn Văn A"
                    className={`w-full h-11 rounded-lg px-3.5 text-sm border ${
                      fieldErrors.recipientName
                        ? "border-[#A62B2B] bg-[#FCECEC]"
                        : "border-[#D8C3AE] bg-[#FFFFFF]"
                    }`}
                  />
                  {fieldErrors.recipientName ? (
                    <p role="alert" className="mt-1 text-xs text-[#A62B2B] font-medium">
                      {fieldErrors.recipientName}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label
                    htmlFor="addr-recipientPhone"
                    className="block text-sm font-semibold mb-1.5"
                  >
                    Số điện thoại <span className="text-[#A62B2B]">*</span>
                  </label>
                  <input
                    id="addr-recipientPhone"
                    type="tel"
                    inputMode="tel"
                    value={recipientPhone}
                    onChange={(e) => {
                      setRecipientPhone(e.target.value);
                      if (fieldErrors.recipientPhone) {
                        setFieldErrors((f) => ({ ...f, recipientPhone: "" }));
                      }
                    }}
                    placeholder="0912345678"
                    className={`w-full h-11 rounded-lg px-3.5 text-sm border ${
                      fieldErrors.recipientPhone
                        ? "border-[#A62B2B] bg-[#FCECEC]"
                        : "border-[#D8C3AE] bg-[#FFFFFF]"
                    }`}
                  />
                  {fieldErrors.recipientPhone ? (
                    <p role="alert" className="mt-1 text-xs text-[#A62B2B] font-medium">
                      {fieldErrors.recipientPhone}
                    </p>
                  ) : null}
                </div>
              </div>

              <div>
                <label
                  htmlFor="addr-province"
                  className="block text-sm font-semibold mb-1.5"
                >
                  Tỉnh / Thành phố <span className="text-[#A62B2B]">*</span>
                </label>
                <input
                  id="addr-province"
                  list="addr-provinces"
                  type="text"
                  value={province}
                  onChange={(e) => {
                    setProvince(e.target.value);
                    if (fieldErrors.province) {
                      setFieldErrors((f) => ({ ...f, province: "" }));
                    }
                  }}
                  placeholder="TP. Hồ Chí Minh"
                  className={`w-full h-11 rounded-lg px-3.5 text-sm border ${
                    fieldErrors.province
                      ? "border-[#A62B2B] bg-[#FCECEC]"
                      : "border-[#D8C3AE] bg-[#FFFFFF]"
                  }`}
                />
                <datalist id="addr-provinces">
                  {COMMON_PROVINCES.map((p) => (
                    <option key={p} value={p} />
                  ))}
                </datalist>
                {fieldErrors.province ? (
                  <p role="alert" className="mt-1 text-xs text-[#A62B2B] font-medium">
                    {fieldErrors.province}
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor="addr-addressDetail"
                  className="block text-sm font-semibold mb-1.5"
                >
                  Địa chỉ chi tiết <span className="text-[#A62B2B]">*</span>
                </label>
                <input
                  id="addr-addressDetail"
                  type="text"
                  value={addressDetail}
                  onChange={(e) => {
                    setAddressDetail(e.target.value);
                    if (fieldErrors.addressDetail) {
                      setFieldErrors((f) => ({ ...f, addressDetail: "" }));
                    }
                  }}
                  placeholder="VD: 123 Lê Lợi, Phường Bến Thành, Quận 1"
                  className={`w-full h-11 rounded-lg px-3.5 text-sm border ${
                    fieldErrors.addressDetail
                      ? "border-[#A62B2B] bg-[#FCECEC]"
                      : "border-[#D8C3AE] bg-[#FFFFFF]"
                  }`}
                />
                {fieldErrors.addressDetail ? (
                  <p role="alert" className="mt-1 text-xs text-[#A62B2B] font-medium">
                    {fieldErrors.addressDetail}
                  </p>
                ) : null}
              </div>

              <label className="flex items-center gap-2.5 min-h-[44px] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isDefault}
                  onChange={(e) => setIsDefault(e.target.checked)}
                  className="w-4 h-4 accent-[#362720]"
                />
                <span className="text-sm font-medium text-[#362720]">
                  Đặt làm địa chỉ nhận hàng mặc định
                </span>
              </label>

              <div className="pt-2 flex flex-col-reverse sm:flex-row gap-3">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setFormOpen(false)}
                  className="flex-1 min-h-[44px] rounded-lg border border-[#362720] text-[#362720] hover:bg-[#FAF1E4] text-sm font-semibold cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 min-h-[44px] rounded-lg bg-[#362720] text-[#FFF8EF] hover:bg-[#4A362C] disabled:opacity-50 text-sm font-semibold cursor-pointer"
                >
                  {saving
                    ? "Đang lưu..."
                    : editingAddress
                      ? "Lưu thay đổi"
                      : "Thêm địa chỉ"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Delete Confirmation Modal */}
      {deleteTarget ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#362720]/50"
            aria-hidden="true"
            onClick={() => !deleting && setDeleteTarget(null)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-address-title"
            className="relative z-10 w-full max-w-[440px] rounded-2xl bg-[#FFF8EF] text-[#362720] border border-[#E8D9C8] shadow-[0_16px_40px_rgba(54,39,32,0.2)] p-6"
          >
            <h2
              id="delete-address-title"
              className="font-display text-2xl font-bold text-[#362720]"
            >
              Xóa địa chỉ này?
            </h2>
            <p className="mt-2 text-sm text-[#5F4B41] leading-relaxed">
              Bạn chắc chắn muốn xóa địa chỉ{" "}
              <strong className="text-[#362720]">
                {deleteTarget.addressDetail}, {deleteTarget.province}
              </strong>
              ?
            </p>
            <div className="mt-6 flex flex-col-reverse sm:flex-row gap-3">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="flex-1 min-h-[44px] rounded-lg border border-[#362720] text-[#362720] hover:bg-[#FAF1E4] text-sm font-semibold cursor-pointer"
              >
                Giữ lại
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="flex-1 min-h-[44px] rounded-lg bg-[#A62B2B] text-[#FFFFFF] hover:bg-[#8B2222] disabled:opacity-50 text-sm font-semibold cursor-pointer"
              >
                {deleting ? "Đang xóa..." : "Xác nhận xóa"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </AccountShell>
  );
}
