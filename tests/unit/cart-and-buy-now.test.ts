import { describe, expect, it } from "vitest";
import {
  BUY_NOW_STORAGE_KEY,
  clearBuyNowItem,
  getBuyNowItem,
  setBuyNowItem,
} from "@/store/buy-now-store";
import {
  CART_STORAGE_KEY,
  MAX_CART_LINES,
  mergeCartItems,
  readCartFromStorage,
  removeCartLine,
  updateCartLineQuantity,
  writeCartToStorage,
  type CartStoredItem,
} from "@/store/cart-store";

const sampleLipstickA: CartStoredItem = {
  productId: "prod-lip-1",
  variantId: "var-coral",
  quantity: 1,
  snapshotPrice: 299000,
  name: "Son Kem Lì Matte Lip Cream",
  slug: "son-kem-li-matte-lip-cream",
  variantName: "01 Coral Sugar",
  thumbnailUrl: "/images/products/lip-1.png",
  maxStock: 10,
};

const sampleLipstickB: CartStoredItem = {
  ...sampleLipstickA,
  variantId: "var-peach",
  variantName: "02 Peach Tea",
  maxStock: 5,
};

const sampleCushion: CartStoredItem = {
  productId: "prod-face-1",
  variantId: null,
  quantity: 1,
  snapshotPrice: 349000,
  name: "Phấn Nước Glow Cushion",
  slug: "phan-nuoc-glow-cushion",
  variantName: null,
  thumbnailUrl: "/images/products/face-1.png",
  maxStock: 25,
};

describe("Cart logic (BR-CART-01..17)", () => {
  it("merges identical (productId, variantId) items and caps quantity at min(20, maxStock)", () => {
    let items: CartStoredItem[] = [];
    items = mergeCartItems(items, { ...sampleLipstickA, quantity: 4 }).items;
    const second = mergeCartItems(items, { ...sampleLipstickA, quantity: 8 });
    expect(second.items).toHaveLength(1);
    // maxStock is 10 -> capped at 10
    expect(second.items[0].quantity).toBe(10);
    expect(second.error).toContain("10");

    // Cushion has maxStock 25 -> capped at 20
    const cushionRes = mergeCartItems([], { ...sampleCushion, quantity: 25 });
    expect(cushionRes.items[0].quantity).toBe(20);
  });

  it("keeps different variants of the same product as separate line items", () => {
    let items = mergeCartItems([], sampleLipstickA).items;
    items = mergeCartItems(items, sampleLipstickB).items;
    expect(items).toHaveLength(2);
    expect(items[0].variantId).toBe("var-coral");
    expect(items[1].variantId).toBe("var-peach");
  });

  it("enforces max 30 distinct cart lines", () => {
    let items: CartStoredItem[] = [];
    for (let i = 0; i < MAX_CART_LINES; i++) {
      items = mergeCartItems(items, {
        ...sampleCushion,
        productId: `prod-${i}`,
        slug: `prod-${i}`,
      }).items;
    }
    expect(items).toHaveLength(30);

    const overflow = mergeCartItems(items, {
      ...sampleCushion,
      productId: "prod-31",
      slug: "prod-31",
    });
    expect(overflow.items).toHaveLength(30);
    expect(overflow.error).toContain("30");
  });

  it("updates quantity and removes lines cleanly", () => {
    const items = mergeCartItems([], sampleLipstickA).items;
    const updated = updateCartLineQuantity(items, "prod-lip-1", "var-coral", 3);
    expect(updated[0].quantity).toBe(3);

    const removed = removeCartLine(updated, "prod-lip-1", "var-coral");
    expect(removed).toHaveLength(0);
  });

  it("strips unexpected/PII properties when writing cart to localStorage", () => {
    const dirtyItem = {
      ...sampleCushion,
      customerName: "Nguyễn Minh Thư",
      customerPhone: "0912345678",
      addressDetail: "123 Lê Lợi",
    } as unknown as CartStoredItem;

    writeCartToStorage([dirtyItem]);
    const raw = window.localStorage.getItem(CART_STORAGE_KEY) || "";
    expect(raw).not.toContain("Nguyễn Minh Thư");
    expect(raw).not.toContain("0912345678");
    expect(raw).not.toContain("123 Lê Lợi");
    expect(readCartFromStorage()).toHaveLength(1);
  });
});

describe("Buy Now session isolation (BR-CART-15 / TC52)", () => {
  it("writes to sessionStorage['lemonade_buy_now_session'] without touching localStorage['lemonade_cart']", () => {
    const initialCart = [sampleLipstickA, sampleLipstickB];
    writeCartToStorage(initialCart);

    setBuyNowItem(sampleCushion);

    const storedBuyNow = getBuyNowItem();
    expect(storedBuyNow?.productId).toBe(sampleCushion.productId);
    expect(window.sessionStorage.getItem(BUY_NOW_STORAGE_KEY)).toBeTruthy();

    // Main cart remains 100% intact
    const cartAfterBuyNow = readCartFromStorage();
    expect(cartAfterBuyNow).toHaveLength(2);
    expect(cartAfterBuyNow[0].variantId).toBe("var-coral");
    expect(cartAfterBuyNow[1].variantId).toBe("var-peach");

    // Clearing Buy Now session keeps main cart intact
    clearBuyNowItem();
    expect(getBuyNowItem()).toBeNull();
    expect(readCartFromStorage()).toHaveLength(2);
  });
});
