import type { Metadata } from "next";
import { PolicyLayout } from "@/components/policies/PolicyLayout";

export const metadata: Metadata = {
  title: "Chính sách bảo mật",
  description: "Cam kết bảo mật thông tin khách hàng và nguyên tắc lưu trữ an toàn tại LEMONADE.",
};

export default function PrivacyPolicyPage() {
  return (
    <PolicyLayout activeKey="privacy" title="Chính sách bảo mật">
      <section className="space-y-2">
        <h2 className="font-display text-2xl font-semibold text-[#362720]">
          1. Nguyên tắc thu thập &amp; lưu trữ dữ liệu
        </h2>
        <p>
          Thông tin người nhận (họ tên, số điện thoại, email, địa chỉ giao hàng) chỉ được sử dụng để xử lý đơn hàng và hỗ trợ tra cứu trạng thái đơn hàng trong phạm vi môn học Thương mại điện tử.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-display text-2xl font-semibold text-[#362720]">
          2. Bảo mật trình duyệt &amp; mã truy cập đơn hàng
        </h2>
        <ul className="list-disc pl-5 space-y-1.5 text-[#5F4B41]">
          <li>
            Trình duyệt chỉ lưu danh sách sản phẩm giỏ hàng (không chứa họ tên, số điện thoại hay địa chỉ cá nhân) trong <code>localStorage</code>.
          </li>
          <li>
            Mã truy cập đơn hàng (<code>X-Order-Token</code>) được lưu tạm trong <code>sessionStorage</code> theo từng tab trình duyệt và không bao giờ gắn vào đường dẫn URL.
          </li>
          <li>
            Trang tra cứu đơn hàng công khai luôn che mờ một phần tên, số điện thoại và địa chỉ để hạn chế lộ lọt thông tin.
          </li>
        </ul>
      </section>
    </PolicyLayout>
  );
}
