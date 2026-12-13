import type { Metadata } from "next";
import { PolicyLayout } from "@/components/policies/PolicyLayout";

export const metadata: Metadata = {
  title: "Chính sách đổi trả",
  description: "Quy định đổi trả sản phẩm minh bạch trong 7 ngày tại LEMONADE.",
};

export default function ReturnPolicyPage() {
  return (
    <PolicyLayout activeKey="return" title="Chính sách đổi trả">
      <section className="space-y-2">
        <h2 className="font-display text-2xl font-semibold text-[#362720]">
          1. Điều kiện áp dụng đổi trả
        </h2>
        <p>
          Trong phạm vi mô phỏng cửa hàng mỹ phẩm, LEMONADE. hỗ trợ tiếp nhận yêu cầu đổi trả trong vòng <strong>7 ngày</strong> kể từ khi nhận hàng đối với các trường hợp:
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-[#5F4B41]">
          <li>Sản phẩm bị hư hỏng, rò rỉ hoặc móp méo trong quá trình vận chuyển.</li>
          <li>Giao nhầm phân loại màu sắc hoặc thiếu số lượng so với đơn hàng đã đặt.</li>
          <li>Sản phẩm đổi trả còn nguyên tem niêm phong và chưa qua sử dụng.</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="font-display text-2xl font-semibold text-[#362720]">
          2. Hủy đơn hàng trực tuyến
        </h2>
        <p>
          Đơn hàng đang ở trạng thái <strong>Chờ thanh toán</strong> hoặc đơn hàng <strong>COD chưa thanh toán</strong> có thể hủy trực tiếp trên trang Thanh toán hoặc Kết quả đơn hàng. Hệ thống sẽ tự động hoàn trả tồn kho giữ chỗ ngay lập tức.
        </p>
      </section>
    </PolicyLayout>
  );
}
