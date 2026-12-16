import type { Metadata } from "next";
import { AccountNotificationsClient } from "@/components/account/AccountNotificationsClient";

export const metadata: Metadata = {
  title: "Thông báo tài khoản | LEMONADE.",
  robots: { index: false, follow: false },
};

export default function AccountNotificationsPage() {
  return <AccountNotificationsClient />;
}
