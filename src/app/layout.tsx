import type { Metadata } from "next";
import { Cormorant_Garamond, Be_Vietnam_Pro } from "next/font/google";
import "./globals.css";
import { SITE_CONFIG_FALLBACK, type SiteConfig } from "@/config/site-config";
import { fetchCategories, fetchSiteConfig } from "@/lib/api-client";
import type { CategoryItem } from "@/types/api";
import { SiteConfigProvider } from "@/store/site-config-context";
import { CartProvider } from "@/store/cart-store";
import { UiOverlayProvider } from "@/store/ui-overlay-context";
import { WishlistProvider } from "@/store/wishlist-context";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { AnnouncementBar } from "@/components/layout/AnnouncementBar";
import { Header } from "@/components/layout/Header";
import { CartDrawer } from "@/components/layout/CartDrawer";
import { Footer } from "@/components/layout/Footer";
import { ChatWidget } from "@/components/chat/ChatWidget";

const cormorant = Cormorant_Garamond({
  subsets: ["latin", "vietnamese"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const beVietnam = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-be-vietnam",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "LEMONADE. — YOUR EVERYDAY BEAUTY",
    template: "%s | LEMONADE.",
  },
  description:
    "LEMONADE. — YOUR EVERYDAY BEAUTY — A little glow, a lot of you. Cửa hàng mỹ phẩm trực tuyến phục vụ môn học Thương mại điện tử (Nhóm 4).",
};

async function getServerBootData(): Promise<{
  siteConfig: SiteConfig;
  categories: CategoryItem[];
}> {
  const [configRes, catRes] = await Promise.allSettled([
    fetchSiteConfig(),
    fetchCategories(),
  ]);
  return {
    siteConfig: configRes.status === "fulfilled" ? configRes.value : SITE_CONFIG_FALLBACK,
    categories: catRes.status === "fulfilled" ? catRes.value.items : [],
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { siteConfig, categories } = await getServerBootData();

  return (
    <html
      lang="vi"
      className={`${cormorant.variable} ${beVietnam.variable}`}
    >
      <body className="min-h-screen flex flex-col bg-[#FFF8EF] text-[#362720] font-sans antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2.5 focus:rounded-lg focus:bg-[#362720] focus:text-[#FFF8EF] focus:text-sm focus:font-semibold"
        >
          Bỏ qua đến nội dung chính
        </a>

        <SiteConfigProvider config={siteConfig}>
          <AuthProvider>
            <WishlistProvider>
              <UiOverlayProvider>
                <CartProvider>
                  <AnnouncementBar />
                  <Header categories={categories} />
                  <main id="main-content" className="flex-1">
                    {children}
                  </main>
                  <Footer />
                  <CartDrawer />
                  <ChatWidget />
                </CartProvider>
              </UiOverlayProvider>
            </WishlistProvider>
          </AuthProvider>
        </SiteConfigProvider>
      </body>
    </html>
  );
}
