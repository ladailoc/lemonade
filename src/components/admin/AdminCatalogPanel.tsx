"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import {
  ApiError,
  createAdminCategory,
  createAdminCoupon,
  createAdminProduct,
  fetchAdminCategories,
  fetchAdminCoupons,
  fetchAdminProducts,
  updateAdminCategory,
  updateAdminCoupon,
  updateAdminProduct,
  updateAdminVariant,
} from "@/lib/api-client";
import { formatViDate, formatVnd } from "@/lib/formatters";
import type { AdminCategoryRow, AdminCouponRow, AdminProductRow } from "@/types/api";
import { StatusBanner } from "@/components/ui/StatusBanner";

export function AdminProductsPanel() {
  const [products, setProducts] = useState<AdminProductRow[]>([]);
  const [categories, setCategories] = useState<AdminCategoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  const [newName, setNewName] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [newSku, setNewSku] = useState("");
  const [newCategoryId, setNewCategoryId] = useState("");
  const [newPrice, setNewPrice] = useState("249000");
  const [newStock, setNewStock] = useState("20");
  const [newThumb, setNewThumb] = useState("/images/products/lip-cream-matte.png");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, cRes] = await Promise.all([fetchAdminProducts(), fetchAdminCategories()]);
      setProducts(pRes.items ?? []);
      setCategories(cRes.items ?? []);
      if (!newCategoryId && cRes.items?.[0]?.id) setNewCategoryId(cRes.items[0].id);
    } catch (err) {
      setMsg({
        tone: "error",
        text: err instanceof ApiError ? err.message : "Không tải được danh sách sản phẩm.",
      });
    } finally {
      setLoading(false);
    }
  }, [newCategoryId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAdjustStock = async (
    product: AdminProductRow,
    variantId: string | null,
    nextStock: number
  ) => {
    setMsg(null);
    try {
      if (variantId) {
        await updateAdminVariant(variantId, { stockQuantity: Math.max(0, nextStock) });
      } else {
        await updateAdminProduct(product.id, { stockQuantity: Math.max(0, nextStock) });
      }
      setMsg({ tone: "success", text: `Đã cập nhật Available Stock cho ${product.name}.` });
      await load();
    } catch (err) {
      setMsg({
        tone: "error",
        text: err instanceof ApiError ? err.message : "Không cập nhật được tồn kho.",
      });
    }
  };

  const handleToggleActive = async (product: AdminProductRow) => {
    setMsg(null);
    try {
      await updateAdminProduct(product.id, { isActive: !product.isActive });
      setMsg({
        tone: "success",
        text: `${product.name} đã chuyển sang ${!product.isActive ? "Đang bán" : "Ngừng bán"}.`,
      });
      await load();
    } catch (err) {
      setMsg({
        tone: "error",
        text: err instanceof ApiError ? err.message : "Không thể cập nhật trạng thái.",
      });
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    try {
      await createAdminProduct({
        categoryId: newCategoryId,
        name: newName.trim(),
        slug: newSlug.trim(),
        sku: newSku.trim().toUpperCase(),
        shortDescription: `Sản phẩm ${newName.trim()} mang lại trải nghiệm trang điểm rạng rỡ mỗi ngày.`,
        description: `${newName.trim()} được thiết kế cho nhu cầu trang điểm tự nhiên, dễ sử dụng hằng ngày.`,
        thumbnailUrl: newThumb.trim(),
        price: Number(newPrice),
        hasVariants: false,
        stockQuantity: Number(newStock),
        isNew: true,
        isActive: true,
      });
      setShowCreate(false);
      setNewName("");
      setNewSlug("");
      setNewSku("");
      setMsg({ tone: "success", text: "Đã tạo sản phẩm mới thành công." });
      await load();
    } catch (err) {
      setMsg({
        tone: "error",
        text: err instanceof ApiError ? err.message : "Không tạo được sản phẩm mới.",
      });
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#362720]">
            Sản phẩm &amp; Tồn kho (Available Stock)
          </h2>
          <p className="text-xs text-[#5F4B41]">
            Cột &ldquo;Sẵn bán&rdquo; là Available Stock; cột &ldquo;Đang giữ (HELD)&rdquo; chỉ đọc để không trừ trùng đơn chờ thanh toán.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="min-h-[44px] px-4 rounded-lg bg-[#362720] text-[#FFF8EF] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Thêm sản phẩm</span>
        </button>
      </div>

      {msg ? <StatusBanner tone={msg.tone} message={msg.text} /> : null}

      {showCreate ? (
        <form
          onSubmit={handleCreateProduct}
          className="rounded-2xl bg-[#FAF1E4] border border-[#E8D9C8] p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          <input
            type="text"
            required
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Tên sản phẩm"
            className="h-11 rounded-lg px-3 text-sm bg-[#FFFFFF] border border-[#D8C3AE]"
          />
          <input
            type="text"
            required
            value={newSlug}
            onChange={(e) => setNewSlug(e.target.value.toLowerCase())}
            placeholder="slug-san-pham"
            className="h-11 rounded-lg px-3 text-sm bg-[#FFFFFF] border border-[#D8C3AE]"
          />
          <input
            type="text"
            required
            value={newSku}
            onChange={(e) => setNewSku(e.target.value.toUpperCase())}
            placeholder="LMN-NEW-001"
            className="h-11 rounded-lg px-3 text-sm bg-[#FFFFFF] border border-[#D8C3AE]"
          />
          <select
            value={newCategoryId}
            onChange={(e) => setNewCategoryId(e.target.value)}
            className="h-11 rounded-lg px-3 text-sm bg-[#FFFFFF] border border-[#D8C3AE]"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <input
            type="number"
            min={1000}
            required
            value={newPrice}
            onChange={(e) => setNewPrice(e.target.value)}
            placeholder="Giá bán (VND)"
            className="h-11 rounded-lg px-3 text-sm bg-[#FFFFFF] border border-[#D8C3AE]"
          />
          <input
            type="number"
            min={0}
            required
            value={newStock}
            onChange={(e) => setNewStock(e.target.value)}
            placeholder="Available Stock"
            className="h-11 rounded-lg px-3 text-sm bg-[#FFFFFF] border border-[#D8C3AE]"
          />
          <input
            type="text"
            required
            value={newThumb}
            onChange={(e) => setNewThumb(e.target.value)}
            placeholder="/images/products/... hoặc https://..."
            className="sm:col-span-2 h-11 rounded-lg px-3 text-sm bg-[#FFFFFF] border border-[#D8C3AE]"
          />
          <button
            type="submit"
            className="min-h-[44px] px-5 rounded-lg bg-[#362720] text-[#FFF8EF] text-sm font-semibold cursor-pointer"
          >
            Lưu sản phẩm mới
          </button>
        </form>
      ) : null}

      <div className="rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] overflow-x-auto">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="bg-[#FAF1E4] border-b border-[#E8D9C8] text-[#5F4B41]">
            <tr>
              <th className="px-4 py-3 font-semibold">Sản phẩm / SKU</th>
              <th className="px-4 py-3 font-semibold text-right">Giá bán</th>
              <th className="px-4 py-3 font-semibold text-right">Available Stock</th>
              <th className="px-4 py-3 font-semibold text-right">Đang giữ (HELD)</th>
              <th className="px-4 py-3 font-semibold text-right">Trạng thái</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8D9C8]">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-[#5F4B41]">
                  Đang tải sản phẩm...
                </td>
              </tr>
            ) : (
              products.map((p) => (
                <tr key={p.id} className="hover:bg-[#FFF8EF]">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-[#362720]">{p.name}</p>
                    <p className="text-[11px] text-[#5F4B41]">
                      {p.sku} • {p.category.name}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums">
                    {formatVnd(p.price)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {p.hasVariants ? (
                      <div className="space-y-1 inline-block text-right">
                        {p.variants.slice(0, 3).map((v) => (
                          <div key={v.id} className="flex items-center justify-end gap-1.5 text-xs">
                            <span className="text-[#5F4B41]">{v.name}:</span>
                            <button
                              type="button"
                              onClick={() => handleAdjustStock(p, v.id, v.stockQuantity + 5)}
                              className="px-2 py-0.5 rounded bg-[#FAF1E4] border border-[#D8C3AE] font-semibold tabular-nums cursor-pointer"
                              title="Bấm để +5 Available Stock"
                            >
                              {v.stockQuantity} (+5)
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleAdjustStock(p, null, (p.stockQuantity ?? 0) + 5)}
                        className="px-2.5 py-1 rounded bg-[#FAF1E4] border border-[#D8C3AE] text-xs font-semibold tabular-nums cursor-pointer"
                        title="Bấm để +5 Available Stock"
                      >
                        {p.stockQuantity ?? 0} (+5)
                      </button>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-[#8C530A] font-semibold">
                    {p.heldQuantity}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleToggleActive(p)}
                      className={`min-h-[34px] px-3 rounded-full text-xs font-semibold cursor-pointer ${
                        p.isActive
                          ? "bg-[#EAF5EE] text-[#1E6B47] border border-[#A9D7BF]"
                          : "bg-[#FCECEC] text-[#A62B2B] border border-[#E8ACAC]"
                      }`}
                    >
                      {p.isActive ? "Đang bán" : "Ngừng bán"}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminCategoriesPanel() {
  const [items, setItems] = useState<AdminCategoryRow[]>([]);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [msg, setMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetchAdminCategories();
      setItems(res.items ?? []);
    } catch {
      // Handled gracefully
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    try {
      await createAdminCategory({ name: name.trim(), slug: slug.trim().toLowerCase(), sortOrder: items.length + 1 });
      setName("");
      setSlug("");
      setMsg({ tone: "success", text: "Đã thêm danh mục mới." });
      await load();
    } catch (err) {
      setMsg({ tone: "error", text: err instanceof ApiError ? err.message : "Không thể thêm danh mục." });
    }
  };

  return (
    <div className="space-y-5">
      <h2 className="font-display text-2xl font-bold text-[#362720]">Quản lý danh mục</h2>
      {msg ? <StatusBanner tone={msg.tone} message={msg.text} /> : null}
      <form onSubmit={handleCreate} className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Tên danh mục mới"
          className="flex-1 h-11 rounded-lg px-3.5 text-sm bg-[#FFFFFF] border border-[#D8C3AE]"
        />
        <input
          type="text"
          required
          value={slug}
          onChange={(e) => setSlug(e.target.value.toLowerCase())}
          placeholder="slug-danh-muc"
          className="flex-1 h-11 rounded-lg px-3.5 text-sm bg-[#FFFFFF] border border-[#D8C3AE]"
        />
        <button
          type="submit"
          className="min-h-[44px] px-5 rounded-lg bg-[#362720] text-[#FFF8EF] text-sm font-semibold cursor-pointer"
        >
          Thêm danh mục
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.map((c) => (
          <div
            key={c.id}
            className="rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] p-4 flex items-center justify-between gap-3"
          >
            <div>
              <p className="font-semibold text-[#362720]">{c.name}</p>
              <p className="text-xs text-[#5F4B41]">
                /{c.slug} • {c.productCount} sản phẩm
              </p>
            </div>
            <button
              type="button"
              onClick={async () => {
                await updateAdminCategory(c.id, { isActive: !c.isActive });
                await load();
              }}
              className={`min-h-[36px] px-3 rounded-full text-xs font-semibold cursor-pointer ${
                c.isActive
                  ? "bg-[#EAF5EE] text-[#1E6B47] border border-[#A9D7BF]"
                  : "bg-[#FCECEC] text-[#A62B2B] border border-[#E8ACAC]"
              }`}
            >
              {c.isActive ? "Hiển thị" : "Đang ẩn"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminCouponsPanel() {
  const [coupons, setCoupons] = useState<AdminCouponRow[]>([]);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [discountType, setDiscountType] = useState<"PERCENT" | "FIXED" | "SHIPPING">("FIXED");
  const [discountValue, setDiscountValue] = useState("30000");
  const [minOrderAmount, setMinOrderAmount] = useState("200000");
  const [usageLimit, setUsageLimit] = useState("100");
  const [notifyUsers, setNotifyUsers] = useState(false);
  const [msg, setMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetchAdminCoupons();
      setCoupons(res.items ?? []);
    } catch {
      // Handled gracefully
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const now = new Date();
    const exp = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);
    try {
      await createAdminCoupon({
        code: code.trim().toUpperCase(),
        name: name.trim(),
        discountType,
        discountValue: Number(discountValue),
        minOrderAmount: Number(minOrderAmount),
        usageLimit: Number(usageLimit),
        startsAt: now.toISOString(),
        expiresAt: exp.toISOString(),
        notifyUsers,
      });
      setCode("");
      setName("");
      setNotifyUsers(false);
      setMsg({ tone: "success", text: "Đã phát hành mã ưu đãi mới." });
      await load();
    } catch (err) {
      setMsg({ tone: "error", text: err instanceof ApiError ? err.message : "Không thể tạo mã." });
    }
  };

  return (
    <div className="space-y-5">
      <h2 className="font-display text-2xl font-bold text-[#362720]">Voucher &amp; Khuyến mãi</h2>
      {msg ? <StatusBanner tone={msg.tone} message={msg.text} /> : null}

      <form
        onSubmit={handleCreate}
        className="rounded-2xl bg-[#FAF1E4] border border-[#E8D9C8] p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5"
      >
        <input
          type="text"
          required
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="MÃ VOUCHER (VD: SUMMER30K)"
          className="h-11 rounded-lg px-3 text-sm bg-[#FFFFFF] border border-[#D8C3AE] uppercase font-mono"
        />
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Tên chương trình"
          className="h-11 rounded-lg px-3 text-sm bg-[#FFFFFF] border border-[#D8C3AE]"
        />
        <select
          value={discountType}
          onChange={(e) => setDiscountType(e.target.value as "PERCENT" | "FIXED" | "SHIPPING")}
          className="h-11 rounded-lg px-3 text-sm bg-[#FFFFFF] border border-[#D8C3AE]"
        >
          <option value="FIXED">Giảm tiền mặt (FIXED)</option>
          <option value="PERCENT">Giảm theo % (PERCENT)</option>
          <option value="SHIPPING">Giảm phí vận chuyển (SHIPPING)</option>
        </select>
        <input
          type="number"
          min={1}
          required
          value={discountValue}
          onChange={(e) => setDiscountValue(e.target.value)}
          placeholder="Giá trị giảm"
          className="h-11 rounded-lg px-3 text-sm bg-[#FFFFFF] border border-[#D8C3AE]"
        />
        <input
          type="number"
          min={0}
          required
          value={minOrderAmount}
          onChange={(e) => setMinOrderAmount(e.target.value)}
          placeholder="Đơn tối thiểu (VND)"
          className="h-11 rounded-lg px-3 text-sm bg-[#FFFFFF] border border-[#D8C3AE]"
        />
        <input
          type="number"
          min={1}
          required
          value={usageLimit}
          onChange={(e) => setUsageLimit(e.target.value)}
          placeholder="Tổng lượt sử dụng"
          className="h-11 rounded-lg px-3 text-sm bg-[#FFFFFF] border border-[#D8C3AE]"
        />
        <label className="sm:col-span-2 flex items-center gap-2 text-xs sm:text-sm font-medium cursor-pointer">
          <input
            type="checkbox"
            checked={notifyUsers}
            onChange={(e) => setNotifyUsers(e.target.checked)}
            className="w-4 h-4 accent-[#362720]"
          />
          <span>Gửi thông báo tới thành viên khi phát hành voucher mới này</span>
        </label>
        <button
          type="submit"
          className="min-h-[44px] px-5 rounded-lg bg-[#362720] text-[#FFF8EF] text-sm font-semibold cursor-pointer"
        >
          Tạo voucher
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {coupons.map((c) => (
          <div
            key={c.id}
            className="rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] p-4 flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-sm text-[#362720]">{c.code}</span>
                <span className="text-[11px] rounded bg-[#FAF1E4] px-2 py-0.5 font-semibold text-[#9A5138]">
                  {c.discountType}
                </span>
              </div>
              <p className="text-xs text-[#5F4B41] mt-1">
                Đã dùng: <strong className="tabular-nums">{c.usedCount}/{c.usageLimit}</strong> • Đơn từ{" "}
                {formatVnd(c.minOrderAmount)} • HSD {formatViDate(c.expiresAt)}
              </p>
            </div>
            <button
              type="button"
              onClick={async () => {
                await updateAdminCoupon(c.id, { isActive: !c.isActive });
                await load();
              }}
              className={`min-h-[34px] px-3 rounded-full text-xs font-semibold cursor-pointer shrink-0 ${
                c.isActive
                  ? "bg-[#EAF5EE] text-[#1E6B47] border border-[#A9D7BF]"
                  : "bg-[#FCECEC] text-[#A62B2B] border border-[#E8ACAC]"
              }`}
            >
              {c.isActive ? "Đang bật" : "Đã tắt"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
