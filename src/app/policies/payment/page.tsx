import type { Metadata } from "next";
import { PolicyLayout } from "@/components/policies/PolicyLayout";
import { SITE_CONFIG_FALLBACK } from "@/config/site-config";
import { fetchSiteConfig } from "@/lib/api-client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Chính sách thanh toán",
  description: "Hướng dẫn thanh toán COD và Chuyển khoản QR Sandbox thử nghiệm tại LEMONADE.",
};

export default async function PaymentPolicyPage() {
  const cfg = await fetchSiteConfig().catch(() => SITE_CONFIG_FALLBACK);

  return (
    <PolicyLayout activeKey="payment" title="Chính sách thanh toán">
      <div className="rounded-xl bg-[#FDF3DF] border border-[#E9C47A] text-[#8C530A] px-4 py-3 text-sm font-semibold">
        {cfg.payment.sandboxBanner} — Website không thu tiền thật và không kết nối cổng thanh toán ngân hàng thương mại.
      </div>

      <section className="space-y-2">
        <h2 className="font-display text-2xl font-semibold text-[#362720]">
          1. Thanh toán khi nhận hàng (COD)
        </h2>
        <p>
          Khi chọn phương thức COD, đơn hàng được tạo ở trạng thái <strong>Đã đặt hàng (PLACED)</strong> và trạng thái thanh toán <strong>Chưa thanh toán (UNPAID)</strong>. Khách hàng có thể hủy đơn trực tuyến khi đơn hàng chưa bước vào quá trình chuẩn bị giao nhận.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-display text-2xl font-semibold text-[#362720]">
          2. Chuyển khoản ngân hàng QR (Môi trường Sandbox)
        </h2>
        <p>
          Khi chọn phương thức Chuyển khoản ngân hàng QR (Sandbox), hệ thống tạo phiên thanh toán giữ tồn kho trong{" "}
          <strong>{cfg.payment.attemptExpiryMinutes} phút</strong> theo thời gian máy chủ. Việc mở trang thanh toán hoặc quét mã QR không tự động xác nhận đã thanh toán; trạng thái chỉ chuyển sang <strong>PAID</strong> khi xác thực thành công qua Bảng Mô Phỏng Sandbox với đúng số tiền đơn hàng.
        </p>
      </section>
    </PolicyLayout>
  );
}
