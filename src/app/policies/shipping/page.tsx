import type { Metadata } from "next";
import { PolicyLayout } from "@/components/policies/PolicyLayout";
import { SITE_CONFIG_FALLBACK } from "@/config/site-config";
import { fetchSiteConfig } from "@/lib/api-client";
import { formatVnd } from "@/lib/formatters";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Chính sách vận chuyển",
  description: "Quy định phí vận chuyển (30.000đ và miễn phí từ 500.000đ) tại LEMONADE.",
};

export default async function ShippingPolicyPage() {
  const cfg = await fetchSiteConfig().catch(() => SITE_CONFIG_FALLBACK);
  const fee = formatVnd(cfg.shipping.standardFee);
  const threshold = formatVnd(cfg.shipping.freeShipThreshold);

  return (
    <PolicyLayout activeKey="shipping" title="Chính sách vận chuyển">
      <section className="space-y-2">
        <h2 className="font-display text-2xl font-semibold text-[#362720]">
          1. Biểu phí vận chuyển toàn quốc
        </h2>
        <p>
          LEMONADE. áp dụng mức phí giao hàng đồng giá minh bạch trên toàn quốc và tự động tính toán tại trang Giỏ hàng &amp; Thanh toán:
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-[#5F4B41]">
          <li>
            Đơn hàng có tạm tính <strong>từ {threshold} trở lên</strong>: <strong className="text-[#1E6B47]">Miễn phí vận chuyển (0đ)</strong>.
          </li>
          <li>
            Đơn hàng có tạm tính <strong>dưới {threshold}</strong>: Phí vận chuyển tiêu chuẩn <strong className="text-[#362720]">{fee}</strong>.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="font-display text-2xl font-semibold text-[#362720]">
          2. Thời gian giao hàng dự kiến (Minh họa thực hành)
        </h2>
        <p>
          Đơn hàng sau khi ở trạng thái <strong>Đã đặt hàng (PLACED)</strong> sẽ được xử lý và bàn giao vận chuyển trong 1–3 ngày làm việc đối với khu vực nội thành và 3–5 ngày làm việc đối với các tỉnh thành khác.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-display text-2xl font-semibold text-[#362720]">
          3. Kiểm tra và hủy đơn hàng
        </h2>
        <p>
          Bạn có thể tra cứu tình trạng đơn hàng bất kỳ lúc nào tại trang{" "}
          <strong>Tra cứu đơn hàng</strong> bằng mã đơn hàng và số điện thoại đặt hàng.
        </p>
      </section>
    </PolicyLayout>
  );
}
