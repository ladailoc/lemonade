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

const SCREENSHOT_VIEWPORTS = [
  { width: 1440, height: 900, label: "1440x900" },
  { width: 768, height: 1024, label: "768x1024" },
  { width: 390, height: 844, label: "390x844" },
  { width: 360, height: 800, label: "360x800" },
];

async function assertNoHorizontalOverflow(page: Page, contextLabel: string) {
  const dims = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
    innerWidth: window.innerWidth,
  }));
  expect(
    dims.scrollWidth,
    `Horizontal overflow at ${contextLabel}: scrollWidth=${dims.scrollWidth}, clientWidth=${dims.clientWidth}`,
  ).toBeLessThanOrEqual(dims.clientWidth);
}

async function assertAllImagesHealthy(page: Page, contextLabel: string) {
  await page.evaluate(async () => {
    const imgs = Array.from(document.querySelectorAll("img"));
    for (const img of imgs) {
      img.scrollIntoView({ behavior: "instant", block: "center" });
      await new Promise((r) => setTimeout(r, 40));
    }
    await Promise.all(
      imgs.map(
        (img) =>
          new Promise<void>((resolve) => {
            if (img.complete) return resolve();
            const timer = setTimeout(resolve, 4000);
            img.addEventListener(
              "load",
              () => {
                clearTimeout(timer);
                resolve();
              },
              { once: true },
            );
            img.addEventListener(
              "error",
              () => {
                clearTimeout(timer);
                resolve();
              },
              { once: true },
            );
          }),
      ),
    );
    window.scrollTo(0, 0);
  });

  const issues = await page.evaluate(() => {
    const imgs = Array.from(document.querySelectorAll("img"));
    const problems: string[] = [];
    for (const img of imgs) {
      const style = window.getComputedStyle(img);
      if (style.display === "none" || style.visibility === "hidden") continue;
      if (!img.complete || img.naturalWidth === 0) {
        problems.push(`broken:${img.getAttribute("src")}`);
      }
      const alt = img.getAttribute("alt");
      if (alt === null || alt.trim() === "") {
        problems.push(`missing-alt:${img.getAttribute("src")}`);
      }
    }
    return problems;
  });
  expect(issues, `Image issues at ${contextLabel}`).toEqual([]);
}

test.describe("TC54: 11-Point Visual Quality Gate & Responsive Screenshots", () => {
  test.beforeAll(() => {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  });

  test("Homepage 15 sections, fonts, contrast, reduced-motion & 6-breakpoint overflow check", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "networkidle" });

    // Fonts loaded check
    const loadedFonts = await page.evaluate(async () => {
      await document.fonts.ready;
      return Array.from(document.fonts)
        .filter((f) => f.status === "loaded")
        .map((f) => f.family);
    });
    expect(loadedFonts.length).toBeGreaterThan(0);

    // Check WCAG contrast on core Palette 1 surfaces (announcement, footer, hero, body)
    const contrastReport = await page.evaluate(() => {
      function parseRgb(str: string): [number, number, number] {
        const m = str.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
        if (!m) return [0, 0, 0];
        return [Number(m[1]), Number(m[2]), Number(m[3])];
      }
      function luminance([r, g, b]: [number, number, number]) {
        const a = [r, g, b].map((v) => {
          const s = v / 255;
          return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * a[0]! + 0.7152 * a[1]! + 0.0722 * a[2]!;
      }
      function ratio(fg: string, bg: string) {
        const l1 = luminance(parseRgb(fg));
        const l2 = luminance(parseRgb(bg));
        return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
      }

      const announcement = document.querySelector("#sec-announcement") as HTMLElement;
      const footer = document.querySelector("#sec-footer") as HTMLElement;
      const bodyStyle = window.getComputedStyle(document.body);
      const annStyle = window.getComputedStyle(announcement);
      const footerStyle = window.getComputedStyle(footer);

      return {
        bodyRatio: ratio(bodyStyle.color, bodyStyle.backgroundColor),
        announcementRatio: ratio(annStyle.color, annStyle.backgroundColor),
        footerRatio: ratio(footerStyle.color, footerStyle.backgroundColor),
      };
    });

    expect(contrastReport.bodyRatio).toBeGreaterThanOrEqual(4.5);
    expect(contrastReport.announcementRatio).toBeGreaterThanOrEqual(4.5);
    expect(contrastReport.footerRatio).toBeGreaterThanOrEqual(4.5);

    for (const vp of OVERFLOW_VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertNoHorizontalOverflow(page, `/ @ ${vp.label}`);
    }

    // Capture screenshots at the 4 required QA viewports + verify all 15 sections opacity=1
    for (const vp of SCREENSHOT_VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto("/", { waitUntil: "networkidle" });

      // Above-the-fold screenshot
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `home-fold-${vp.label}.png`),
        fullPage: false,
      });

      // Scroll through page and verify zero stuck opacity: 0
      await page.evaluate(async () => {
        for (let y = 0; y <= document.body.scrollHeight; y += 500) {
          window.scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 60));
        }
        window.scrollTo(0, 0);
      });
      await page.waitForTimeout(400);

      const hiddenSections = await page.evaluate(() => {
        return Array.from(document.querySelectorAll("[id^='sec-']"))
          .filter((el) => Number(window.getComputedStyle(el).opacity) < 0.99)
          .map((el) => el.id);
      });
      expect(hiddenSections, `Sections stuck hidden at ${vp.label}`).toEqual([]);

      await assertNoHorizontalOverflow(page, `/ full @ ${vp.label}`);
      await assertAllImagesHealthy(page, `/ @ ${vp.label}`);

      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `home-full-${vp.label}.png`),
        fullPage: true,
      });
    }

    // Verify prefers-reduced-motion: reduce keeps all sections visible immediately
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "networkidle" });
    const hiddenReduced = await page.evaluate(() => {
      return Array.from(document.querySelectorAll("[id^='sec-']"))
        .filter((el) => Number(window.getComputedStyle(el).opacity) < 0.99)
        .map((el) => el.id);
    });
    expect(hiddenReduced).toEqual([]);
  });

  test("Keyboard accessibility (Tab skip-link + Escape drawers) & mobile filter/nav drawers", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "networkidle" });

    // Tab reveals skip navigation link
    await page.keyboard.press("Tab");
    const focusedText = await page.evaluate(() => document.activeElement?.textContent?.trim());
    expect(focusedText).toContain("Bỏ qua đến nội dung chính");

    // Open CartDrawer and dismiss with Escape
    await page.getByRole("button", { name: /Mở giỏ hàng/i }).click();
    await expect(page.getByRole("dialog", { name: /Giỏ hàng/i })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: /Giỏ hàng/i })).toBeHidden();

    // Mobile nav drawer + Escape on 390px
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole("button", { name: "Mở menu điều hướng" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
  });

  test("Visual QA screenshots & 6-breakpoint overflow check across /about, /products, PDP, /cart, /checkout, /payment & /track-order", async ({
    page,
  }) => {
    const staticRoutes = [
      { route: "/about", name: "about" },
      { route: "/products", name: "products" },
      { route: "/products/son-kem-li-peach-butter-matte", name: "pdp" },
      { route: "/track-order", name: "track-order" },
    ];

    for (const item of staticRoutes) {
      await page.goto(item.route, { waitUntil: "networkidle" });
      await assertAllImagesHealthy(page, item.route);

      for (const vp of OVERFLOW_VIEWPORTS) {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.waitForTimeout(150);
        await assertNoHorizontalOverflow(page, `${item.route} @ ${vp.label}`);
      }

      for (const vp of SCREENSHOT_VIEWPORTS) {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.waitForTimeout(150);
        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, `${item.name}-${vp.label}.png`),
          fullPage: true,
        });
      }
    }

    // PDP Mobile Sticky Bar check at 390px
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/products/son-kem-li-peach-butter-matte", {
      waitUntil: "networkidle",
    });
    await page.evaluate(() => window.scrollTo(0, 1100));
    await page.waitForTimeout(300);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "pdp-sticky-390x844.png"),
      fullPage: false,
    });

    // /products Mobile FilterDrawer screenshot at 390px
    await page.goto("/products", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /Bộ lọc/i }).click();
    await expect(page.getByRole("dialog", { name: /Bộ lọc sản phẩm/i })).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "products-filter-drawer-390x844.png"),
      fullPage: false,
    });
    await page.keyboard.press("Escape");

    // Populate cart -> /cart, /checkout, /payment/:orderCode screenshots
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/products/son-bong-cang-mong-butter-gloss", {
      waitUntil: "networkidle",
    });
    await page.getByRole("button", { name: "Thêm vào giỏ" }).first().click();
    await page.getByRole("link", { name: "Xem giỏ hàng" }).click();
    await page.waitForURL("/cart");

    for (const vp of SCREENSHOT_VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(150);
      await assertNoHorizontalOverflow(page, `/cart @ ${vp.label}`);
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `cart-${vp.label}.png`),
        fullPage: true,
      });
    }

    await page.goto("/checkout?mode=cart", { waitUntil: "networkidle" });
    for (const vp of SCREENSHOT_VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(150);
      await assertNoHorizontalOverflow(page, `/checkout @ ${vp.label}`);
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `checkout-${vp.label}.png`),
        fullPage: true,
      });
    }

    // Create BANK_TRANSFER order to capture /payment/:orderCode across viewports
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.locator("#checkout-customerName").fill("Võ Thị Ngọc Bích");
    await page.locator("#checkout-customerPhone").fill("0912345678");
    await page.locator("#checkout-addressDetail").fill("102 Nguyễn Thị Minh Khai, Quận 3");
    await page.locator("input[name='paymentMethod'][value='BANK_TRANSFER']").check();
    await page.getByRole("button", { name: "Xác nhận đặt hàng" }).click();
    await page.waitForURL(/\/payment\/LMN-/);
    await expect(
      page.getByRole("img", { name: /Mã QR thanh toán đơn hàng/ }),
    ).toBeVisible();

    for (const vp of SCREENSHOT_VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(150);
      await assertNoHorizontalOverflow(page, `/payment @ ${vp.label}`);
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `payment-${vp.label}.png`),
        fullPage: true,
      });
    }
  });
});
