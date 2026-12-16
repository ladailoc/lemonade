import crypto from "node:crypto";
import { expect, test, type Page } from "@playwright/test";

const API_URL = process.env.E2E_API_URL || "http://localhost:4100/api";
const SIMULATOR_KEY = process.env.SIMULATOR_API_KEY || "e2e-sim-key";
const CRON_SECRET = process.env.CRON_SECRET || "e2e-cron-key";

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

async function assertAllImagesLoaded(page: Page) {
  // Scroll through images so lazy-loaded images enter viewport and complete loading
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
            img.addEventListener("load", () => {
              clearTimeout(timer);
              resolve();
            }, { once: true });
            img.addEventListener("error", () => {
              clearTimeout(timer);
              resolve();
            }, { once: true });
          }),
      ),
    );
    window.scrollTo(0, 0);
  });

  const broken = await page.evaluate(() => {
    const imgs = Array.from(document.querySelectorAll("img"));
    return imgs
      .filter((img) => {
        const style = window.getComputedStyle(img);
        if (style.display === "none" || style.visibility === "hidden") return false;
        return !img.complete || img.naturalWidth === 0;
      })
      .map((img) => img.getAttribute("src") || img.alt);
  });
  expect(broken, `Broken images detected: ${broken.join(", ")}`).toEqual([]);
}

test.describe("LEMONADE E2E Functional, Commerce & Security Flows", () => {
  test("TC01, TC32, TC33: Homepage 15 sections, live API data, zero broken images/console errors & Nhóm 4 Footer", async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    await page.goto("/", { waitUntil: "networkidle" });

    // Scroll through entire page so all IntersectionObserver reveals complete
    await page.evaluate(async () => {
      const step = 600;
      for (let y = 0; y <= document.body.scrollHeight; y += step) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 80));
      }
      window.scrollTo(0, 0);
    });
    await page.waitForTimeout(500);

    const sectionIds = [
      "sec-announcement",
      "sec-header",
      "sec-hero",
      "sec-philosophy",
      "sec-categories",
      "sec-best-sellers",
      "sec-spotlight-peak",
      "sec-new-arrivals",
      "sec-shade-story",
      "sec-routine",
      "sec-community-voices",
      "sec-beauty-journal",
      "sec-assurance",
      "sec-newsletter",
      "sec-footer",
    ];

    for (const id of sectionIds) {
      const locator = page.locator(`#${id}`);
      await expect(locator, `Section #${id} must exist`).toBeVisible();
      const opacity = await locator.evaluate((el) => window.getComputedStyle(el).opacity);
      expect(opacity, `Section #${id} must not be trapped at opacity 0`).toBe("1");
    }

    // Live API content verification (TC32)
    await expect(page.locator("#sec-categories")).toContainText("Son môi");
    await expect(page.locator("#sec-categories")).toContainText("Trang điểm mặt");
    await expect(page.locator("#sec-categories")).toContainText("Trang điểm mắt");
    await expect(page.locator("#sec-best-sellers")).toContainText("đ");
    await expect(page.locator("#sec-beauty-journal")).toContainText("Xem tất cả bài viết");

    // Verify all 11 Nhóm 4 members + metadata + disclaimer in Footer (TC33)
    const footer = page.locator("#sec-footer");
    await expect(footer).toContainText("LEMONADE.");
    await expect(footer).toContainText("YOUR EVERYDAY BEAUTY");
    await expect(footer).toContainText("Nhóm 4");
    await expect(footer).toContainText("Thương mại điện tử");
    await expect(footer).toContainText("TS. Vũ Thị Nữ");
    await expect(footer).toContainText("hathibao2006@gmail.com");
    await expect(footer).toContainText("0355608016");
    await expect(footer).toContainText(
      "Website được xây dựng phục vụ mục đích học tập và thực hành môn học, không phải website thương mại chính thức của LEMONADE.",
    );

    const expectedMembers = [
      "Hà Thị Bảo",
      "Võ Thị Ngọc Bích",
      "Nguyễn Vũ Hùng",
      "Đào Duy Thùy Hương",
      "Phạm Thị Mỹ Lệ",
      "Lê Thị Bích Ly",
      "Phạm Hải Phong",
      "Trần Đoàn Thục Quyên",
      "La Thanh Thảo",
      "Nguyễn Minh Thư",
      "Võ Thị Ánh Vy",
    ];
    for (const member of expectedMembers) {
      await expect(footer).toContainText(member);
    }

    await assertAllImagesLoaded(page);
    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test("TC02: /about Brand Story page renders editorial copy, Palette 1 & working CTAs", async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);
    await page.goto("/about", { waitUntil: "networkidle" });

    await expect(page.locator("h1")).toContainText("Câu chuyện LEMONADE.");
    await expect(page.locator("main")).toContainText("YOUR EVERYDAY BEAUTY");
    await expect(page.locator("main a[href='/products']").first()).toBeVisible();
    await expect(page.locator("main a[href='/contact']").first()).toBeVisible();

    await assertAllImagesLoaded(page);
    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test("TC03, TC04, TC06, TC07, TC31: Catalog, Categories, Search, Multi-condition AND Filter, Sort & Empty State", async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    // /products shows seeded catalog with VND pricing and pagination
    await page.goto("/products", { waitUntil: "networkidle" });
    await expect(page.locator("main")).toContainText("Hiển thị 12 / 28 sản phẩm");
    await expect(page.locator("main")).toContainText("299.000đ");

    // Category route /products/category/son-moi shows 5 products
    await page.goto("/products/category/son-moi", { waitUntil: "networkidle" });
    await expect(page.locator("h1")).toContainText("Son môi");
    await expect(page.locator("main")).toContainText("Hiển thị 5 / 5 sản phẩm");

    // Search via Header bar (TC06)
    await page.getByRole("button", { name: "Mở tìm kiếm" }).click();
    await page.locator("#header-search-input").fill("Cushion");
    await page.locator("#sec-header").getByRole("button", { name: "Tìm kiếm", exact: true }).click();
    await page.waitForURL(/\/search\?q=Cushion/);
    await expect(page.locator("h1")).toContainText("Cushion");
    await expect(page.locator("main")).toContainText("Phấn Nước");

    // Combined AND filters + Sort on /products (TC07)
    await page.goto("/products", { waitUntil: "networkidle" });
    await page.locator("aside input[type='radio']").nth(1).check(); // Son môi
    await page.locator("aside #filter-min-price").fill("250000");
    await page.locator("aside #filter-max-price").fill("320000");
    await page.locator("aside input[type='checkbox']").check();
    await page.locator("aside button[type='submit']").click();

    await page.waitForURL(/category=son-moi/);
    await expect(page.locator("main")).toContainText("sản phẩm");
    await page.locator("#catalog-sort").selectOption("price_asc");
    await page.waitForURL(/sort=price_asc/);

    // Empty search / filter state + reset button (TC31)
    await page.goto("/search?q=KhongTonTaiXYZ999", { waitUntil: "networkidle" });
    await expect(page.locator("main")).toContainText("Không tìm thấy sản phẩm phù hợp");
    await page.locator("main").getByRole("button", { name: "Xóa bộ lọc" }).last().click();
    await page.waitForURL(/\/search\?q=KhongTonTaiXYZ999|\/products/);

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test("TC05, TC08-TC14, TC31: PDP variants, CartDrawer <-> /cart sync, merge/separate variants, zero PII & freeship threshold", async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    // Open variant product PDP
    await page.goto("/products/son-kem-li-peach-butter-matte", { waitUntil: "networkidle" });
    await expect(page.locator("h1")).toContainText("Son Kem Lì Peach Butter Matte Lip Cream");
    await expect(page.locator("main")).toContainText("Sản phẩm liên quan");

    // Total stock displayed before selecting variant = sum of 3 variants (25 + 18 + 15 = 58)
    await expect(page.locator("main")).toContainText("Còn 58 sản phẩm");

    // Try adding without selecting a variant -> shows warning
    await page.getByRole("button", { name: "Thêm vào giỏ" }).first().click();
    await expect(page.locator("main")).toContainText("Vui lòng chọn màu sắc / phân loại");

    // Select Variant 03 (priceOverride = 310000, stock = 15)
    await page.getByRole("button", { name: /Chọn màu 03 Peach Milk/i }).click();
    await expect(page.locator("main")).toContainText("310.000đ");
    await expect(page.locator("main")).toContainText("LMN-LIP-001-03");
    await expect(page.locator("main")).toContainText("Còn 15 sản phẩm");

    // Add 1x Variant 03 -> opens CartDrawer
    await page.getByRole("button", { name: "Thêm vào giỏ" }).first().click();
    const drawer = page.getByRole("dialog", { name: /Giỏ hàng/i });
    await expect(drawer).toBeVisible();
    await expect(drawer).toContainText("310.000đ");
    await expect(drawer).toContainText("30.000đ"); // shipping < 500k
    await drawer.getByRole("button", { name: "Đóng giỏ hàng" }).click();

    // Add same Variant 03 again -> merges to quantity 2 (620.000đ >= 500.000đ -> Freeship 0đ)
    await page.getByRole("button", { name: "Thêm vào giỏ" }).first().click();
    await expect(drawer).toContainText("Giỏ hàng (2)");
    await expect(drawer).toContainText("Miễn phí (0đ)");
    await drawer.getByRole("button", { name: "Đóng giỏ hàng" }).click();

    // Select Variant 01 (different variant of same product) -> creates separate line (total qty = 3)
    await page.getByRole("button", { name: /Chọn màu 01 Coral Sugar/i }).click();
    await page.getByRole("button", { name: "Thêm vào giỏ" }).first().click();
    await expect(drawer).toContainText("Giỏ hàng (3)");
    await expect(drawer).toContainText("03 Peach Milk");
    await expect(drawer).toContainText("01 Coral Sugar");

    // Navigate to /cart and verify persistence across reload + zero PII in localStorage (TC12, TC13, TC14)
    await drawer.getByRole("link", { name: "Xem giỏ hàng" }).click();
    await page.waitForURL("/cart");
    await expect(page.locator("main")).toContainText("919.000đ");
    await expect(page.locator("main")).toContainText("Miễn phí (0đ)");

    await page.reload({ waitUntil: "networkidle" });
    await expect(page.locator("main")).toContainText("03 Peach Milk");
    await expect(page.locator("main")).toContainText("01 Coral Sugar");

    const localCartRaw = await page.evaluate(() =>
      window.localStorage.getItem("lemonade_cart"),
    );
    expect(localCartRaw).toBeTruthy();
    expect(localCartRaw).not.toContain("customerName");
    expect(localCartRaw).not.toContain("customerPhone");
    expect(localCartRaw).not.toContain("addressDetail");

    // Reduce quantity & remove a line (TC11)
    const reduceButtons = page.locator("main button[aria-label='Giảm số lượng']");
    await reduceButtons.first().click();
    await expect(page.locator("main")).toContainText("609.000đ");

    const removeButtons = page.locator("main button[aria-label^='Xóa ']");
    await removeButtons.last().click();
    await expect(page.locator("main")).toContainText("310.000đ");
    await expect(page.locator("main")).toContainText("30.000đ"); // dropped below 500k -> shipping 30.000đ

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test("TC52: Isolated Buy Now completes order #3 while keeping 2 items in localStorage['lemonade_cart'] intact", async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    // Add 2 distinct items to cart
    await page.goto("/products/son-bong-cang-mong-butter-gloss", {
      waitUntil: "networkidle",
    });
    await page.getByRole("button", { name: "Thêm vào giỏ" }).first().click();
    await page.getByRole("button", { name: "Đóng giỏ hàng" }).click();

    await page.goto("/products/phan-phu-kiem-dau-silk-powder", {
      waitUntil: "networkidle",
    });
    await page.getByRole("button", { name: "Thêm vào giỏ" }).first().click();
    await page.getByRole("button", { name: "Đóng giỏ hàng" }).click();

    const cartBefore = await page.evaluate(() =>
      JSON.parse(window.localStorage.getItem("lemonade_cart") || "[]"),
    );
    expect(cartBefore).toHaveLength(2);

    // Click Mua ngay on a 3rd product
    await page.goto("/products/mascara-chuot-mi-cong-curl-fix", {
      waitUntil: "networkidle",
    });
    await page.getByRole("button", { name: "Mua ngay" }).click();
    await page.waitForURL("/checkout?mode=buy-now");

    await expect(page.locator("main")).toContainText(
      "Giỏ hàng hiện tại của bạn vẫn được giữ nguyên",
    );

    await page.locator("#checkout-customerName").fill("Nguyễn Minh Thư");
    await page.locator("#checkout-customerPhone").fill("+84 912-345.678");
    await page.locator("#checkout-addressDetail").fill("123 Lê Lợi, Phường Bến Thành, Quận 1");
    await page.getByRole("button", { name: "Xác nhận đặt hàng" }).click();

    await page.waitForURL(/\/payment\/LMN-/);
    await expect(page.locator("main")).toContainText("Đặt hàng thành công (COD)");

    // Verify Buy Now cleared, while main cart STILL has exact 2 original items
    const storageAfter = await page.evaluate(() => ({
      cart: JSON.parse(window.localStorage.getItem("lemonade_cart") || "[]"),
      buyNow: window.sessionStorage.getItem("lemonade_buy_now_session"),
    }));
    expect(storageAfter.buyNow).toBeNull();
    expect(storageAfter.cart).toHaveLength(2);

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test("TC15-TC18, TC24, TC26, TC27, TC30, TC50: Cart Checkout validation, COD lifecycle, Cancel, Track Order & Multi-Tab Recovery", async ({
    page,
    browser,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    // Add item to cart and go to /checkout?mode=cart
    await page.goto("/products/son-bong-cang-mong-butter-gloss", {
      waitUntil: "networkidle",
    });
    await page.getByRole("button", { name: "Thêm vào giỏ" }).first().click();
    await page.getByRole("link", { name: "Đặt hàng ngay" }).click();
    await page.waitForURL("/checkout?mode=cart");

    // TC15: Inline validation on invalid inputs
    await page.locator("#checkout-customerName").fill("A");
    await page.locator("#checkout-customerPhone").fill("091234567");
    await page.locator("#checkout-addressDetail").fill("123");
    await page.getByRole("button", { name: "Xác nhận đặt hàng" }).click();
    await expect(page.locator("main")).toContainText("Họ và tên phải có ít nhất 2 ký tự");
    await expect(page.locator("main")).toContainText("Số điện thoại Việt Nam không hợp lệ");
    await expect(page.locator("main")).toContainText("Địa chỉ chi tiết phải có ít nhất 5 ký tự");

    // TC16: Phone normalization + COD order creation
    await page.locator("#checkout-customerName").fill("Hà Thị Bảo");
    await page.locator("#checkout-customerPhone").fill("+84 355-608.016");
    await page.locator("#checkout-customerEmail").fill("hathibao2006@gmail.com");
    await page.locator("#checkout-addressDetail").fill("20 Nguyễn Huệ, Phường Bến Nghé, Quận 1");
    await page.getByRole("button", { name: "Xác nhận đặt hàng" }).click();

    await page.waitForURL(/\/payment\/LMN-/);
    const paymentUrl = page.url();
    const orderCode = decodeURIComponent(paymentUrl.split("/payment/")[1]!);
    expect(paymentUrl).not.toContain("token=");

    // TC27: Cart cleared after checkout
    const cartAfter = await page.evaluate(() =>
      window.localStorage.getItem("lemonade_cart"),
    );
    expect(cartAfter === null || cartAfter === "[]").toBe(true);

    // TC18: COD confirmation on /payment/:orderCode
    await expect(page.locator("main")).toContainText("Đặt hàng thành công (COD)");
    await expect(page.locator("main")).toContainText("0355608016");

    // Navigate to /order-result/:orderCode (TC26)
    await page.getByRole("link", { name: "Xem trang kết quả đơn hàng" }).click();
    await page.waitForURL(`/order-result/${orderCode}`);
    await expect(page.locator("main")).toContainText("Đặt hàng thành công (COD)");
    await expect(page.locator("main")).toContainText("Đã đặt hàng");

    // TC50: Same-tab reload keeps order accessible via sessionStorage
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.locator("main")).toContainText(orderCode);

    // TC50: Brand-new browser context (empty sessionStorage) triggers PhoneVerificationGate & recovers
    const newContext = await browser.newContext();
    const newTab = await newContext.newPage();
    await newTab.goto(`${new URL(page.url()).origin}/order-result/${orderCode}`, {
      waitUntil: "networkidle",
    });
    await expect(newTab.locator("h1")).toContainText("Xác minh quyền xem đơn hàng");
    await newTab.locator("#verify-order-phone").fill("84355608016");
    await newTab.getByRole("button", { name: "Xác minh và mở đơn hàng" }).click();
    await expect(newTab.locator("main")).toContainText("Đặt hàng thành công (COD)");
    await newContext.close();

    // TC30: /track-order lookup shows masked PII & handles mismatch generically
    await page.goto("/track-order", { waitUntil: "networkidle" });
    await page.locator("#track-order-code").fill(orderCode);
    await page.locator("#track-order-phone").fill("0999999999");
    await page.getByRole("button", { name: "Tra cứu đơn hàng" }).click();
    await expect(page.locator("main")).toContainText("Không tìm thấy đơn hàng");

    await page.locator("#track-order-phone").fill("+84 355 608 016");
    await page.getByRole("button", { name: "Tra cứu đơn hàng" }).click();
    await expect(page.locator("main")).toContainText("035****016");
    await expect(page.locator("main")).toContainText("***");

    // TC24: Customer Cancel COD order from /order-result/:orderCode
    await page.getByRole("link", { name: "Mở chi tiết đơn hàng" }).click();
    await page.waitForURL(`/order-result/${orderCode}`);
    await page.getByRole("button", { name: "Hủy đơn hàng" }).click();
    const cancelDialog = page.getByRole("dialog", { name: /Xác nhận hủy đơn hàng/i });
    await expect(cancelDialog).toBeVisible();
    await cancelDialog.getByRole("button", { name: "Xác nhận hủy đơn" }).click();
    await expect(page.locator("main")).toContainText("Đơn hàng đã bị hủy");

    expect(pageErrors).toEqual([]);
    const unexpectedErrors = consoleErrors.filter(
      (msg) => !msg.includes("status of 404"),
    );
    expect(unexpectedErrors).toEqual([]);
  });

  test("TC17, TC19-TC23, TC43, TC44: Bank Transfer QR Sandbox, Wrong Amount, FAIL, EXPIRE, Retry & SUCCESS", async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    await page.goto("/products/sap-bat-sang-butter-highlighter-balm", {
      waitUntil: "networkidle",
    });
    await page.getByRole("button", { name: "Mua ngay" }).click();
    await page.waitForURL("/checkout?mode=buy-now");

    await page.locator("#checkout-customerName").fill("Trần Đoàn Thục Quyên");
    await page.locator("#checkout-customerPhone").fill("0987654321");
    await page.locator("#checkout-addressDetail").fill("45 Tràng Tiền, Hoàn Kiếm");
    await page.locator("input[name='paymentMethod'][value='BANK_TRANSFER']").check();
    await page.getByRole("button", { name: "Xác nhận đặt hàng" }).click();

    await page.waitForURL(/\/payment\/LMN-/);
    const orderCode = decodeURIComponent(page.url().split("/payment/")[1]!);

    // TC19: Sandbox banner, QR SVG, countdown & simulator visible; never auto-PAID
    await expect(page.locator("main")).toContainText(
      "[MÔI TRƯỜNG THỬ NGHIỆM - KHÔNG PHẢI GIAO DỊCH THẬT]",
    );
    await expect(page.getByRole("img", { name: /Mã QR thanh toán đơn hàng/ })).toBeVisible();
    await expect(page.locator("main")).toContainText("Còn lại:");
    await expect(page.locator("main")).toContainText("Chờ thanh toán");

    // TC44: Wrong amount triggers AMOUNT_MISMATCH -> FAILED (never PAID)
    await page.locator("#sandbox-amount").fill("1000");
    await page.getByRole("button", { name: "Mô phỏng Thành công (PAID)" }).click();
    await expect(page.locator("main")).toContainText("Thanh toán thất bại");
    await expect(page.locator("main")).not.toContainText("Đã thanh toán");

    // TC23: Retry -> Attempt #2 (redirects back to /payment/:orderCode)
    await page.getByRole("button", { name: "Thử thanh toán lại" }).click();
    await page.waitForURL(`/payment/${orderCode}`);
    await expect(page.locator("main")).toContainText("Lượt thanh toán #2");

    // TC21: Explicit FAIL simulation -> FAILED
    await page.getByRole("button", { name: "Mô phỏng Thất bại (FAIL)" }).click();
    await expect(page.locator("main")).toContainText("Thanh toán chưa thành công");

    // Retry -> Attempt #3, then TC22 EXPIRE simulation
    await page.getByRole("button", { name: "Thử thanh toán lại" }).click();
    await expect(page.locator("main")).toContainText("Lượt thanh toán #3");
    await page.getByRole("button", { name: "Mô phỏng Hết hạn (EXPIRE)" }).click();
    await expect(page.locator("main")).toContainText("Phiên thanh toán đã hết hạn");

    // Retry -> Attempt #4, then TC20 SUCCESS simulation
    await page.getByRole("button", { name: "Thử thanh toán lại" }).click();
    await expect(page.locator("main")).toContainText("Lượt thanh toán #4");
    const attempt4Text = await page.locator("main").innerText();
    const paymentCodeMatch = attempt4Text.match(/PAY-\d{8}-[A-Z0-9]+/);
    expect(paymentCodeMatch).toBeTruthy();
    const attempt4Code = paymentCodeMatch![0];

    await page.getByRole("button", { name: "Mô phỏng Thành công (PAID)" }).click();

    await page.waitForURL(`/order-result/${orderCode}`);
    await expect(page.locator("main")).toContainText(
      "Thanh toán thành công & Đã tiếp nhận đơn hàng",
    );

    // TC43: Replaying simulator against already PAID order returns 409 ALREADY_PAID
    const orderToken = await page.evaluate(
      (code) => sessionStorage.getItem(`lemonade_order_token_${code}`) || "",
      orderCode,
    );
    const replayRes = await page.request.post("/api/sandbox/simulate", {
      headers: {
        Origin: new URL(page.url()).origin,
        ...(orderToken ? { "X-Order-Token": orderToken } : {}),
      },
      data: {
        orderCode,
        paymentCode: attempt4Code,
        transactionId: `SBX-REPLAY-${Date.now()}`,
        amount: 319000,
        outcome: "SUCCESS",
      },
    });
    expect(replayRes.status()).toBe(409);

    expect(pageErrors).toEqual([]);
    const unexpectedErrors = consoleErrors.filter(
      (msg) => !msg.includes("status of 400"),
    );
    expect(unexpectedErrors).toEqual([]);
  });

  test("TC39: Checkout PriceChangeModal blocks stale total (409 PRICE_CHANGED) until user confirms new price", async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    await page.goto("/products/phan-phu-kiem-dau-silk-powder", {
      waitUntil: "networkidle",
    });
    await page.getByRole("button", { name: "Mua ngay" }).click();

    // Intercept ONLY cart/validate once to simulate stale client-known price before DB price check
    let interceptedOnce = false;
    await page.route("**/cart/validate", async (route) => {
      if (!interceptedOnce) {
        interceptedOnce = true;
        const response = await route.fetch();
        const json = await response.json();
        json.pricing.subtotal = 150000;
        json.pricing.totalAmount = 180000;
        await route.fulfill({ response, json });
        return;
      }
      await route.continue();
    });

    await page.waitForURL("/checkout?mode=buy-now");
    await page.locator("#checkout-customerName").fill("Lê Thị Bích Ly");
    await page.locator("#checkout-customerPhone").fill("0912345678");
    await page.locator("#checkout-addressDetail").fill("99 Hai Bà Trưng, Quận 1");

    // Submitting sends stale agreedTotal=180000 to REAL backend -> Backend returns 409 PRICE_CHANGED
    await page.getByRole("button", { name: "Xác nhận đặt hàng" }).click();

    const modal = page.getByRole("dialog", { name: /Giá sản phẩm vừa thay đổi/i });
    await expect(modal).toBeVisible();
    await expect(modal).toContainText("180.000đ");

    await modal.getByRole("button", { name: "Xác nhận giá mới và tiếp tục" }).click();
    await expect(modal).toBeHidden();

    // Re-submit with confirmed server price -> succeeds 201
    await page.getByRole("button", { name: "Xác nhận đặt hàng" }).click();
    await page.waitForURL(/\/payment\/LMN-/);

    expect(pageErrors).toEqual([]);
    const unexpectedErrors = consoleErrors.filter(
      (msg) => !msg.includes("status of 409"),
    );
    expect(unexpectedErrors).toEqual([]);
  });

  test("TC35: Blog (/blog & /blog/:slug), Contact (/contact), 4 Policies & Homepage Sec 14 Newsletter", async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    // Blog list & detail
    await page.goto("/blog", { waitUntil: "networkidle" });
    const blogLinks = page.locator("main a[href^='/blog/']");
    expect(await blogLinks.count()).toBeGreaterThanOrEqual(4);
    await blogLinks.first().click();
    await page.waitForURL(/\/blog\/.+/);
    await expect(page.locator("main h1")).toBeVisible();

    // Contact form validation + submit
    await page.goto("/contact", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Gửi tin nhắn" }).click();
    await expect(page.locator("main")).toContainText("Họ và tên phải có ít nhất 2 ký tự");

    await page.locator("#contact-fullName").fill("Phạm Hải Phong");
    await page.locator("#contact-contactInfo").fill("phong.nhom4@example.com");
    await page.locator("#contact-subject").fill("Kiểm thử E2E Liên hệ");
    await page.locator("#contact-message").fill("Nội dung kiểm thử gửi tin nhắn liên hệ từ Playwright.");
    await page.getByRole("button", { name: "Gửi tin nhắn" }).click();
    await expect(page.locator("main")).toContainText("Cảm ơn bạn đã liên hệ LEMONADE");

    // 4 Policy pages synchronized with site-config
    for (const path of [
      "/policies/shipping",
      "/policies/payment",
      "/policies/return",
      "/policies/privacy",
    ]) {
      await page.goto(path, { waitUntil: "networkidle" });
      await expect(page.locator("main h1")).toBeVisible();
      await expect(page.locator("main")).toContainText("hathibao2006@gmail.com");
    }
    await page.goto("/policies/shipping", { waitUntil: "networkidle" });
    await expect(page.locator("main")).toContainText("30.000đ");
    await expect(page.locator("main")).toContainText("500.000đ");

    // Newsletter subscription & duplicate check
    const uniqueEmail = `qa-${Date.now()}@example.com`;
    await page.goto("/", { waitUntil: "networkidle" });
    const newsletterInput = page.locator("#newsletter-email");
    await newsletterInput.scrollIntoViewIfNeeded();
    await newsletterInput.fill(uniqueEmail);
    await page.locator("#sec-newsletter button[type='submit']").click();
    await expect(page.locator("#sec-newsletter")).toContainText("Đăng ký nhận bản tin thành công");

    await newsletterInput.fill(uniqueEmail);
    await page.locator("#sec-newsletter button[type='submit']").click();
    await expect(page.locator("#sec-newsletter")).toContainText(
      "Email này đã đăng ký nhận bản tin trước đó",
    );

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test("TC29, TC34 (local), TC41, TC47, TC49, TC50: API Security, Headers, Robots/Sitemap, Boundary Validation & 3x Idempotency", async ({
    page,
    request,
  }) => {
    // TC34 local health & SEO endpoints
    const healthRes = await request.get(`${API_URL}/health`);
    expect(healthRes.status()).toBe(200);
    const healthBody = await healthRes.json();
    expect(healthBody.status).toBe("ok");
    expect(healthBody.db).toBe("up");
    expect(healthBody.serverTime).toBeTruthy();

    const robotsRes = await page.request.get("/robots.txt");
    expect(robotsRes.status()).toBe(200);
    const robotsTxt = await robotsRes.text();
    expect(robotsTxt).toContain("/checkout");
    expect(robotsTxt).toContain("/payment/");

    const sitemapRes = await page.request.get("/sitemap.xml");
    expect(sitemapRes.status()).toBe(200);
    expect(await sitemapRes.text()).toContain("<urlset");

    // TC49: Transactional Cache-Control: no-store & noindex metadata
    for (const route of ["/checkout", "/track-order"]) {
      const res = await page.goto(route, { waitUntil: "domcontentloaded" });
      expect(res?.headers()["cache-control"]).toContain("no-store");
      const robotsMeta = await page.locator("meta[name='robots']").getAttribute("content");
      expect(robotsMeta).toContain("noindex");
    }

    // TC49: ?token= query param forbidden
    const qTokRes = await request.get(`${API_URL}/orders/LMN-20261213-TEST?token=abc`);
    expect(qTokRes.status()).toBe(401);

    // TC50: X-Order-Token cannot call simulator
    const privRes = await request.post(`${API_URL}/sandbox/payments/simulate`, {
      headers: { "X-Order-Token": "a".repeat(64) },
      data: {
        orderCode: "LMN-20261213-TEST",
        paymentCode: "PAY-TEST",
        transactionId: "SBX-PRIV-CHECK",
        amount: 329000,
        outcome: "SUCCESS",
      },
    });
    expect([401, 403]).toContain(privRes.status());

    // Fetch a product for API boundary & 3x idempotency tests
    const prodsRes = await request.get(`${API_URL}/products?pageSize=20`);
    const prodsJson = await prodsRes.json();
    const simpleProd = prodsJson.items.find(
      (p: { hasVariants: boolean; totalStock: number }) => !p.hasVariants && p.totalStock >= 5,
    );
    expect(simpleProd).toBeTruthy();

    // TC29: > 30 items and > 100,000,000 VND rejected
    const tooManyItems = Array.from({ length: 31 }, () => ({
      productId: simpleProd.id,
      variantId: null,
      quantity: 1,
    }));
    const overLinesRes = await request.post(`${API_URL}/orders`, {
      headers: { "Idempotency-Key": crypto.randomUUID() },
      data: {
        mode: "cart",
        customerName: "Võ Thị Ánh Vy",
        customerPhone: "0912345678",
        province: "TP. Hồ Chí Minh",
        addressDetail: "123 Lê Lợi, Quận 1",
        paymentMethod: "COD",
        items: tooManyItems,
      },
    });
    expect(overLinesRes.status()).toBe(400);

    // TC41: 3x identical retries return the exact same single order
    const idemKey = crypto.randomUUID();
    const orderPayload = {
      mode: "buy-now",
      customerName: "Nguyễn Vũ Hùng",
      customerPhone: "0912345678",
      province: "Hà Nội",
      addressDetail: "12 Phố Huế, Hai Bà Trưng",
      paymentMethod: "BANK_TRANSFER",
      items: [{ productId: simpleProd.id, variantId: null, quantity: 1 }],
    };

    const r1 = await request.post(`${API_URL}/orders`, {
      headers: { "Idempotency-Key": idemKey },
      data: orderPayload,
    });
    const r2 = await request.post(`${API_URL}/orders`, {
      headers: { "Idempotency-Key": idemKey },
      data: orderPayload,
    });
    const r3 = await request.post(`${API_URL}/orders`, {
      headers: { "Idempotency-Key": idemKey },
      data: orderPayload,
    });
    expect(r1.status()).toBe(201);
    expect(r2.status()).toBe(201);
    expect(r3.status()).toBe(201);
    const j1 = await r1.json();
    const j2 = await r2.json();
    const j3 = await r3.json();
    expect(j2.order.orderCode).toBe(j1.order.orderCode);
    expect(j3.order.orderCode).toBe(j1.order.orderCode);

    // TC47: Deplete remaining stock and verify retry after EXPIRED -> 409 INSUFFICIENT_STOCK_FOR_RETRY
    // First expire j1 via simulator
    const expRes = await request.post(`${API_URL}/sandbox/payments/simulate`, {
      headers: { "X-Simulator-Key": SIMULATOR_KEY },
      data: {
        orderCode: j1.order.orderCode,
        paymentCode: j1.paymentAttempt.paymentCode,
        transactionId: `SBX-TC47-EXP-${Date.now()}`,
        amount: j1.order.totalAmount,
        outcome: "EXPIRE",
      },
    });
    expect(expRes.status()).toBe(200);

    // Drain remaining stock via COD orders (quantities <= 20 per line)
    const freshProdRes = await request.get(`${API_URL}/products/${simpleProd.slug}`);
    const freshProd = (await freshProdRes.json()).product;
    let remaining = freshProd.totalStock as number;
    const drainOrderTokens: Array<{ orderCode: string; token: string }> = [];
    while (remaining > 0) {
      const take = Math.min(20, remaining);
      const drainRes = await request.post(`${API_URL}/orders`, {
        headers: { "Idempotency-Key": crypto.randomUUID() },
        data: {
          mode: "buy-now",
          customerName: "Đào Duy Thùy Hương",
          customerPhone: "0912345678",
          province: "TP. Hồ Chí Minh",
          addressDetail: "55 Pasteur, Quận 1",
          paymentMethod: "COD",
          items: [{ productId: simpleProd.id, variantId: null, quantity: take }],
        },
      });
      expect(drainRes.status()).toBe(201);
      const drainJson = await drainRes.json();
      drainOrderTokens.push({
        orderCode: drainJson.order.orderCode,
        token: drainJson.orderAccessToken,
      });
      remaining -= take;
    }

    const retryDepleted = await request.post(
      `${API_URL}/orders/${j1.order.orderCode}/payments/retry`,
      {
        headers: { "X-Order-Token": j3.orderAccessToken },
        data: {},
      },
    );
    expect(retryDepleted.status()).toBe(409);
    const retryDepletedJson = await retryDepleted.json();
    expect(retryDepletedJson.error.code).toBe("INSUFFICIENT_STOCK_FOR_RETRY");

    // Clean up drained stock by cancelling those temporary orders
    for (const o of drainOrderTokens) {
      await request.post(`${API_URL}/orders/${o.orderCode}/cancel`, {
        headers: { "X-Order-Token": o.token },
        data: { reason: "QA cleanup" },
      });
    }

    // Verify cron endpoint works with X-Cron-Secret
    const cronRes = await request.post(`${API_URL}/internal/jobs/expire-payments`, {
      headers: { "X-Cron-Secret": CRON_SECRET },
    });
    expect(cronRes.status()).toBe(200);
  });

  test("TC53: Cold-start >= 5s delay notice and unreachable API fallback without crash", async ({
    page,
  }) => {
    // 1. Slow API >= 5s on /products client re-query -> ColdStartNotice appears
    await page.goto("/products", { waitUntil: "networkidle" });
    await page.route("**/api/products**", async (route) => {
      await new Promise((r) => setTimeout(r, 4500));
      await route.continue();
    });
    await page.locator("#catalog-sort").selectOption("price_desc");
    await expect(page.locator("main")).toContainText(
      "Máy chủ đang khởi động lại, vui lòng chờ thêm vài giây",
    );

    // 2. Unreachable backend -> friendly Vietnamese error + Retry button
    await page.unroute("**/api/products**");
    await page.route("**/api/products**", (route) => route.abort("failed"));
    await page.locator("#catalog-sort").selectOption("newest");
    await expect(page.locator("main")).toContainText("Không thể kết nối đến máy chủ LEMONADE");
    await expect(page.getByRole("button", { name: "Thử lại" })).toBeVisible();
  });
});
