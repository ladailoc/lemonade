import fs from "node:fs";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";

const SCREENSHOT_DIR = path.resolve(__dirname, "../../test-results/visual-qa");

const OVERFLOW_VIEWPORTS = [
  { width: 360, height: 800, label: "360x800" },
  { width: 390, height: 844, label: "390x844" },
  { width: 768, height: 1024, label: "768x1024" },
  { width: 1024, height: 768, label: "1024x768" },
  { width: 1440, height: 900, label: "1440x900" },
  { width: 1920, height: 1080, label: "1920x1080" },
];

function attachErrorListeners(page: Page) {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];

  page.on("console", (msg) => {
    if (msg.type() === "error") {
      consoleErrors.push(msg.text());
    }
  });
  page.on("pageerror", (err) => {
    pageErrors.push(err.message);
  });

  return { consoleErrors, pageErrors };
}

async function assertNoHorizontalOverflow(page: Page, contextLabel: string) {
  const dims = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(
    dims.scrollWidth,
    `Horizontal overflow at ${contextLabel}: scrollWidth=${dims.scrollWidth}, clientWidth=${dims.clientWidth}`,
  ).toBeLessThanOrEqual(dims.clientWidth);
}

test.describe("V4.1 Full Journey, Hybrid Chat & 6-Breakpoint Visual QA", () => {
  test.beforeAll(() => {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  });

  test("Promotions Voucher Center & 6-category catalog responsive check", async ({ page }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    await page.goto("/promotions", { waitUntil: "networkidle" });
    await expect(page.locator("main")).toContainText("WELCOME10");
    await expect(page.locator("main")).toContainText("FREESHIP30");

    for (const vp of OVERFLOW_VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(120);
      await assertNoHorizontalOverflow(page, `/promotions @ ${vp.label}`);
    }

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "promotions-1440x900.png"),
      fullPage: true,
    });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "promotions-390x844.png"),
      fullPage: true,
    });

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test("Customer Auth, Account Center, Address Book, Wishlist & Notifications", async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/register", { waitUntil: "networkidle" });

    const uniqueEmail = `e2e-customer-${Date.now()}@lemonade.local`;
    await page.locator("#register-fullName").fill("Nguyễn Minh Thư");
    await page.locator("#register-email").fill(uniqueEmail);
    await page.locator("#register-phone").fill("0912345678");
    await page.locator("#register-password").fill("CustomerDemo@2026!");
    await page.locator("#register-confirmPassword").fill("CustomerDemo@2026!");
    await page.getByRole("button", { name: "Tạo tài khoản" }).click();

    await page.waitForURL((url) => !url.pathname.startsWith("/register"), { timeout: 15_000 });

    const accountRoutes = [
      "/account",
      "/account/orders",
      "/account/addresses",
      "/account/wishlist",
      "/account/notifications",
    ];

    for (const route of accountRoutes) {
      await page.goto(route, { waitUntil: "networkidle" });
      await assertNoHorizontalOverflow(page, `${route} @ 1440x900`);
    }

    await page.goto("/account", { waitUntil: "networkidle" });
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "account-1440x900.png"),
      fullPage: true,
    });

    await page.setViewportSize({ width: 390, height: 844 });
    await assertNoHorizontalOverflow(page, "/account @ 390x844");
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "account-390x844.png"),
      fullPage: true,
    });

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test("TC142 & Hybrid Chat: FAQ, Guest Live Chat persistence & Mobile PDP non-overlap", async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "networkidle" });

    const launcher = page.getByRole("button", { name: "Mở hộp hỗ trợ LEMONADE. Care" });
    await expect(launcher).toBeVisible();
    await launcher.click();

    const chatDialog = page.getByRole("dialog", { name: "Hỗ trợ trực tuyến LEMONADE. Care" });
    await expect(chatDialog).toBeVisible();

    // Test FAQ Chatbot scripted response first
    await chatDialog.getByRole("button", { name: "Phí vận chuyển & Chính sách giao hàng" }).click();
    await expect(chatDialog).toContainText("500.000đ");

    // Switch to Live Chat and send a guest message
    await chatDialog.getByRole("button", { name: "Nhân viên hỗ trợ", exact: true }).click();
    const startBtn = chatDialog.getByRole("button", {
      name: "Bắt đầu cuộc trò chuyện với nhân viên LEMONADE. Care",
    });
    if (await startBtn.isVisible().catch(() => false)) {
      await startBtn.click();
    }

    const msgText = `Khach hoi tu E2E ${Date.now()}`;
    await chatDialog.getByLabel("Nhập tin nhắn hỗ trợ").fill(msgText);
    await chatDialog.getByRole("button", { name: "Gửi tin nhắn" }).click();
    await expect(chatDialog).toContainText(msgText);

    // Reload, reopen widget, switch to Live Chat tab, and verify guest session persists
    await page.reload({ waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Mở hộp hỗ trợ LEMONADE. Care" }).click();
    const reopenedDialog = page.getByRole("dialog", { name: "Hỗ trợ trực tuyến LEMONADE. Care" });
    await reopenedDialog.getByRole("button", { name: "Nhân viên hỗ trợ", exact: true }).click();
    await expect(reopenedDialog).toContainText(msgText);
    await page.getByRole("button", { name: "Thu gọn cửa sổ chat" }).click();

    // Mobile 390x844 PDP sticky add-to-cart bar non-overlap check (TC142)
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/products/son-kem-li-peach-butter-matte", { waitUntil: "networkidle" });
    await page.evaluate(() => window.scrollTo(0, 1100));
    await page.waitForTimeout(300);

    const mobileLauncher = page.getByRole("button", { name: "Mở hộp hỗ trợ LEMONADE. Care" });
    await expect(mobileLauncher).toBeVisible();
    const launcherBox = await mobileLauncher.boundingBox();
    const stickyAddBtn = page.getByRole("button", { name: /Thêm vào giỏ|Chọn màu/i }).last();
    const stickyBox = await stickyAddBtn.boundingBox();

    if (launcherBox && stickyBox) {
      const overlaps =
        launcherBox.x < stickyBox.x + stickyBox.width &&
        launcherBox.x + launcherBox.width > stickyBox.x &&
        launcherBox.y < stickyBox.y + stickyBox.height &&
        launcherBox.y + launcherBox.height > stickyBox.y;
      expect(overlaps, "ChatWidget launcher must not overlap PDP mobile sticky CTA").toBe(false);
    }

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "pdp-chat-mobile-390x844.png"),
      fullPage: false,
    });

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test("Admin Dashboard 9 modules & Customer Support Inbox", async ({ page }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/login", { waitUntil: "networkidle" });

    await page.getByLabel("Email").fill("admin-demo@lemonade.local");
    await page.locator("#login-password").fill("AdminDemo@2026!");
    await page.getByRole("button", { name: "Đăng nhập" }).click();
    await page.waitForURL((url) => !url.pathname.startsWith("/login"), { timeout: 15_000 });

    await page.goto("/admin", { waitUntil: "networkidle" });

    const tabNames = [
      "Tổng quan",
      "Đơn hàng",
      "Sản phẩm & Kho",
      "Danh mục",
      "Voucher",
      "Đánh giá",
      "Khách hàng",
      "Liên hệ & Log",
      "Hỗ trợ Chat",
    ];

    for (const tab of tabNames) {
      await page.getByRole("button", { name: tab }).click();
      await page.waitForTimeout(150);
    }

    await expect(page.locator("#main-content")).toContainText("LEMONADE. Care");
    await assertNoHorizontalOverflow(page, "/admin @ 1440x900");
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "admin-support-1440x900.png"),
      fullPage: true,
    });

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });
});
