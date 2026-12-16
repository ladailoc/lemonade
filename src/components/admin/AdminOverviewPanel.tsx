"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AlertTriangle, BarChart3, MessageSquare, Package, ShoppingBag, Users } from "lucide-react";
import { ApiError, fetchAdminOverview } from "@/lib/api-client";
import { formatVnd } from "@/lib/formatters";
import type { AdminOverviewResponse } from "@/types/api";
import { StatusBanner } from "@/components/ui/StatusBanner";

export function AdminOverviewPanel() {
  const [range, setRange] = useState<"7d" | "30d">("7d");
  const [data, setData] = useState<AdminOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAdminOverview(range);
      setData(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Không thể tải tổng quan hệ thống.");
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#362720]">Tổng quan vận hành</h2>
          <p className="text-xs text-[#5F4B41]">
            Tách biệt rõ Doanh thu COD hoàn tất thực tế và Giá trị giao dịch mô phỏng Sandbox.
          </p>
        </div>
        <div className="flex gap-2">
          {(["7d", "30d"] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={`min-h-[40px] px-4 rounded-lg border text-xs font-semibold cursor-pointer ${
                range === r
                  ? "bg-[#362720] text-[#FFF8EF] border-[#362720]"
                  : "bg-[#FFFFFF] text-[#362720] border-[#D8C3AE]"
              }`}
            >
              {r === "7d" ? "7 ngày qua" : "30 ngày qua"}
            </button>
          ))}
        </div>
      </div>

      {error ? <StatusBanner tone="error" message={error} onRetry={load} /> : null}

      {loading || !data ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-[#F3E6D6] animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] p-5">
              <p className="text-xs font-semibold text-[#5F4B41] flex items-center gap-1.5">
                <ShoppingBag className="w-4 h-4 text-[#9A5138]" aria-hidden="true" />
                <span>Tổng đơn hàng / Đang chờ xử lý</span>
              </p>
              <p className="text-2xl font-bold text-[#362720] mt-2 tabular-nums">
                {data.kpis.totalOrders}{" "}
                <span className="text-sm font-medium text-[#9A5138]">
                  ({data.kpis.pendingOrders} chờ xử lý)
                </span>
              </p>
            </div>

            <div className="rounded-2xl bg-[#EAF5EE] border border-[#A9D7BF] p-5">
              <p className="text-xs font-semibold text-[#1E6B47] flex items-center gap-1.5">
                <BarChart3 className="w-4 h-4" aria-hidden="true" />
                <span>Doanh thu COD đã hoàn tất ({range})</span>
              </p>
              <p className="text-2xl font-bold text-[#1E6B47] mt-2 tabular-nums">
                {formatVnd(data.kpis.confirmedCodRevenue)}
              </p>
            </div>

            <div className="rounded-2xl bg-[#FDF3DF] border border-[#E9C47A] p-5">
              <p className="text-xs font-semibold text-[#8C530A] flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                <span>Giao dịch Sandbox thử nghiệm ({range})</span>
              </p>
              <p className="text-2xl font-bold text-[#8C530A] mt-2 tabular-nums">
                {formatVnd(data.kpis.sandboxSimulatedRevenue)}
              </p>
              <p className="text-[11px] text-[#8C530A] mt-0.5">
                {data.kpis.sandboxSucceededAttempts} lượt mô phỏng thành công (không phải tiền thật)
              </p>
            </div>

            <div className="rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] p-5">
              <p className="text-xs font-semibold text-[#5F4B41] flex items-center gap-1.5">
                <Package className="w-4 h-4 text-[#9A5138]" aria-hidden="true" />
                <span>Sản phẩm đang mở bán</span>
              </p>
              <p className="text-2xl font-bold text-[#362720] mt-2 tabular-nums">
                {data.kpis.activeProducts}
              </p>
            </div>

            <div className="rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] p-5">
              <p className="text-xs font-semibold text-[#5F4B41] flex items-center gap-1.5">
                <Users className="w-4 h-4 text-[#9A5138]" aria-hidden="true" />
                <span>Khách hàng thành viên</span>
              </p>
              <p className="text-2xl font-bold text-[#362720] mt-2 tabular-nums">
                {data.kpis.activeCustomers}
              </p>
            </div>

            <div className="rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] p-5">
              <p className="text-xs font-semibold text-[#5F4B41] flex items-center gap-1.5">
                <MessageSquare className="w-4 h-4 text-[#9A5138]" aria-hidden="true" />
                <span>Liên hệ mới &amp; Chat đang mở</span>
              </p>
              <p className="text-2xl font-bold text-[#362720] mt-2 tabular-nums">
                {data.kpis.pendingContacts} liên hệ • {data.kpis.openChats} chat
              </p>
            </div>
          </div>

          <StatusBanner tone="info" message={data.revenueNote} />

          <div className="rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[#FAF1E4] border-b border-[#E8D9C8] text-[#5F4B41]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Ngày</th>
                  <th className="px-4 py-3 font-semibold text-right">Số đơn</th>
                  <th className="px-4 py-3 font-semibold text-right">COD hoàn tất</th>
                  <th className="px-4 py-3 font-semibold text-right">Sandbox QR (Thử nghiệm)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8D9C8]">
                {data.dailySeries.slice(-10).reverse().map((row) => (
                  <tr key={row.date} className="hover:bg-[#FFF8EF]">
                    <td className="px-4 py-2.5 font-medium tabular-nums">{row.date}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{row.orderCount}</td>
                    <td className="px-4 py-2.5 text-right font-semibold text-[#1E6B47] tabular-nums">
                      {formatVnd(row.confirmedRevenue)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold text-[#8C530A] tabular-nums">
                      {formatVnd(row.sandboxVolume)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
