import { test, expect } from '@playwright/test';
import { App, PRODUCTS, ALL_PRODUCT_NAMES, TOTAL_PRODUCTS } from '../src';

/**
 * TC-02 | Inventory (Products) module
 * Product list, sorting-এর চারটি option, add/remove to cart
 * আর cart badge-এর min/max boundary এখানে check করা হয়।
 */
test.describe('TC-02 | Inventory / Products', () => {
  // test.fail() = জানা defect, এখনো আছে বলে test fail করাই প্রত্যাশিত (CI সবুজ থাকে)।
  // Defect fix হলে test pass করবে, Playwright সেটাকে "expected to fail, but passed" বলে
  // লাল করবে — তখন test.fail() সরিয়ে সাধারণ test() করে দিতে হবে।
  let app: App;

  // beforeEach — login করে Products page-এ পৌঁছানো, প্রতিটি test-এর common setup।
  test.beforeEach(async ({ page }) => {
    app = new App(page);
    await app.loginAsStandardUser();
  });

  // afterEach — Reset App State দিয়ে cart খালি করে তারপর logout,
  // কারণ SauceDemo cart-এর state localStorage-এ রেখে দেয়।
  test.afterEach(async () => {
    await app.inventory.safeCleanup();
  });

  // TC-02.1 — Positive: ৬টি product তাদের নাম, price, image সহ দেখা যায়
  test('TC-02.1 | Positive: six products render with name, price and image', async () => {
    await expect(app.inventory.items).toHaveCount(TOTAL_PRODUCTS);
    const names = await app.inventory.productNames();
    // সব expected product নামই list-এ আছে কিনা
    for (const expectedName of ALL_PRODUCT_NAMES) expect(names).toContain(expectedName);
    // প্রতিটি product-এর price, description আর image থাকতে হবে
    await expect(app.inventory.itemPrices).toHaveCount(TOTAL_PRODUCTS);
    await expect(app.inventory.itemDescriptions).toHaveCount(TOTAL_PRODUCTS);
    await expect(app.inventory.itemImages).toHaveCount(TOTAL_PRODUCTS);
  });

  // TC-02.2 — Positive: প্রতিটি product-এর price সঠিক
  test('TC-02.2 | Positive: every product shows its correct price', async () => {
    for (const product of Object.values(PRODUCTS)) {
      const card = app.inventory.itemCard(product.name);
      await expect(card.locator('.inventory_item_price')).toHaveText(`$${product.price}`);
    }
  });

  // TC-02.3 — Positive: প্রতিটি product-এর image broken নয়
  test('TC-02.3 | Positive: no product image is broken', async () => {
    const count = await app.inventory.itemImages.count();
    for (let i = 0; i < count; i++) {
      const img = app.inventory.itemImages.nth(i);
      await expect(img).toBeVisible();
      // naturalWidth 0 হলে image load হয়নি
      const naturalWidth = await img.evaluate((el: HTMLImageElement) => el.naturalWidth);
      expect(naturalWidth, `image ${i} load হয়নি`).toBeGreaterThan(0);
    }
  });

  // TC-02.4 — Positive: একটি product cart-এ add করলে badge 1 হয়
  test('TC-02.4 | Positive: adding one product sets the cart badge to 1', async () => {
    await app.inventory.addItemToCart(PRODUCTS.backpack.name);
    await expect(app.inventory.cartBadge).toHaveText('1');
    // Add করার পর button-টি Remove হয়ে যায়
    expect(await app.inventory.buttonTextFor(PRODUCTS.backpack.name)).toBe('Remove');
  });

  // TC-02.5 — Positive: একাধিক product add করলে badge সঠিক গুনে
  test('TC-02.5 | Positive: adding several products counts them all', async () => {
    await app.inventory.addItemsToCart([
      PRODUCTS.backpack.name,
      PRODUCTS.bikeLight.name,
      PRODUCTS.onesie.name,
    ]);
    await expect(app.inventory.cartBadge).toHaveText('3');
  });

  // TC-02.6 — Boundary (max): ছয়টি product-ই add করা যায়, badge 6
  test('TC-02.6 | Boundary (max): all six products can be added, badge reads 6', async () => {
    await app.inventory.addItemsToCart([...ALL_PRODUCT_NAMES]);
    await expect(app.inventory.cartBadge).toHaveText(String(TOTAL_PRODUCTS));
  });

  // TC-02.7 — Boundary (min): সব remove করলে badge একেবারে থাকে না
  test('TC-02.7 | Boundary (min): removing everything leaves no badge at all', async () => {
    await app.inventory.addItemsToCart([...ALL_PRODUCT_NAMES]);
    await expect(app.inventory.cartBadge).toHaveText(String(TOTAL_PRODUCTS));
    for (const name of ALL_PRODUCT_NAMES) await app.inventory.removeItemFromCart(name);
    // ০ হলে badge-টি একদমই render হয় না, "0" লেখা থাকে না
    await expect(app.inventory.cartBadge).toHaveCount(0);
    expect(await app.inventory.cartCount()).toBe(0);
  });

  // TC-02.8 — Positive: Remove করলে button আবার Add to cart হয়
  test('TC-02.8 | Positive: Remove turns the button back into Add to cart', async () => {
    await app.inventory.addItemToCart(PRODUCTS.fleeceJacket.name);
    await app.inventory.removeItemFromCart(PRODUCTS.fleeceJacket.name);
    expect(await app.inventory.buttonTextFor(PRODUCTS.fleeceJacket.name)).toBe('Add to cart');
  });

  // TC-02.9 — Positive: Sorting — Name (A to Z), default order
  test('TC-02.9 | Positive: sorting by Name (A to Z)', async () => {
    await app.inventory.sortBy('az');
    const names = await app.inventory.productNames();
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
    await expect(app.inventory.activeSortLabel).toHaveText('Name (A to Z)');
  });

  // TC-02.10 — Positive: Sorting — Name (Z to A)
  test('TC-02.10 | Positive: sorting by Name (Z to A)', async () => {
    await app.inventory.sortBy('za');
    const names = await app.inventory.productNames();
    expect(names).toEqual([...names].sort((a, b) => b.localeCompare(a)));
  });

  // TC-02.11 — Positive: Sorting — Price (low to high), boundary value check
  test('TC-02.11 | Positive: sorting by Price (low to high), first and last checked', async () => {
    await app.inventory.sortBy('lohi');
    const prices = await app.inventory.productPrices();
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
    // প্রথম আর শেষ item-ই আসল boundary — সবচেয়ে কম ও সবচেয়ে বেশি price
    expect(prices[0]).toBe(PRODUCTS.onesie.price);
    expect(prices[prices.length - 1]).toBe(PRODUCTS.fleeceJacket.price);
  });

  // TC-02.12 — Positive: Sorting — Price (high to low), boundary value check
  test('TC-02.12 | Positive: sorting by Price (high to low), first and last checked', async () => {
    await app.inventory.sortBy('hilo');
    const prices = await app.inventory.productPrices();
    expect(prices).toEqual([...prices].sort((a, b) => b - a));
    expect(prices[0]).toBe(PRODUCTS.fleeceJacket.price);
    expect(prices[prices.length - 1]).toBe(PRODUCTS.onesie.price);
  });

  // TC-02.13 — Positive: sort করলেও cart-এর selection হারায় না
  test('TC-02.13 | Positive: sorting keeps the cart selection', async () => {
    await app.inventory.addItemToCart(PRODUCTS.backpack.name);
    await app.inventory.sortBy('hilo');
    await expect(app.inventory.cartBadge).toHaveText('1');
    // Sort-এর পরও ওই product-এর button Remove-ই থাকবে
    expect(await app.inventory.buttonTextFor(PRODUCTS.backpack.name)).toBe('Remove');
  });

  // TC-02.14 — Positive: page reload করলেও cart badge টিকে থাকে
  test('TC-02.14 | Positive: the cart badge survives a page reload', async ({ page }) => {
    await app.inventory.addItemToCart(PRODUCTS.bikeLight.name);
    await page.reload();
    await app.inventory.expectLoaded();
    await expect(app.inventory.cartBadge).toHaveText('1');
  });

  // TC-02.16 — Sorting dropdown-এ ঠিক চারটি option আছে
  test('TC-02.16 | Positive: the sort dropdown offers exactly four options', async () => {
    const options = await app.inventory.sortDropdown.locator('option').allTextContents();
    expect(options.map((o) => o.trim())).toEqual([
      'Name (A to Z)',
      'Name (Z to A)',
      'Price (low to high)',
      'Price (high to low)',
    ]);
  });
  // TC-02.17 — cart icon header-এর ভিতরে, ডান দিকে, sort dropdown-এর উপর নয়
  test('TC-02.17 | Positive: the cart icon sits in the header and clears the sort dropdown', async ({ page }) => {
    const cart = await app.inventory.cartLink.boundingBox();
    const header = await page.locator('#header_container').boundingBox();
    expect(cart, 'cart icon-এর box পাওয়া যায়নি').not.toBeNull();
    expect(header).not.toBeNull();
    // Icon টি header-এর ভিতরেই থাকা চাই
    expect(cart!.y).toBeGreaterThanOrEqual(header!.y - 1);
    expect(cart!.y + cart!.height).toBeLessThanOrEqual(header!.y + header!.height + 1);
    // আর header-এর ডান অর্ধেকে
    expect(cart!.x).toBeGreaterThan(header!.width / 2);
    // Sort dropdown-এর উপর পড়ে গেলে দুটোই ব্যবহার করা কঠিন হয়
    expect(
      await app.inventory.elementsOverlap(app.inventory.cartLink, app.inventory.sortDropdown),
      'cart icon আর sort dropdown একটির উপর আরেকটি পড়েছে',
    ).toBe(false);
  });

  // TC-02.18 — প্রতিটি দাম $0.00 format-এ, দুই দশমিক সহ
  test('TC-02.18 | Positive: every price is formatted with two decimals', async () => {
    const prices = (await app.inventory.itemPrices.allTextContents()).map((p) => p.trim());
    // "$23.2" এর মতো এক দশমিকের দাম ভুল বোঝায়
    const malformed = prices.filter((p) => !/^\$\d+\.\d{2}$/.test(p));
    expect(malformed, `format ভাঙা: ${malformed.join(', ')}`).toEqual([]);
  });

  // TC-02.19 — sidebar-এর All Items দিয়ে ফিরলে দাম বদলায় না
  test('TC-02.19 | Positive: prices stay the same after navigating back with All Items', async () => {
    const before = await app.inventory.productPrices();
    await app.inventory.openMenu();
    await app.inventory.allItemsLink.click();
    await app.inventory.expectLoaded();
    // Catalog-এর দাম navigation-এ বদলানোর কথা নয়
    expect(await app.inventory.productPrices()).toEqual(before);
  });

  // TC-02.20 — page reload করলেও দাম একই থাকে
  test('TC-02.20 | Positive: prices stay the same after a reload', async ({ page }) => {
    const before = await app.inventory.productPrices();
    await page.reload();
    await app.inventory.expectLoaded();
    expect(await app.inventory.productPrices()).toEqual(before);
  });
  // TC-02.21 — product খুলে ফিরে এলে filter-এর পছন্দ থাকা উচিত
  test.fail('TC-02.21 | Defect check: the sort choice should survive opening a product and coming back', async () => {
    await app.inventory.sortBy('hilo');
    const before = await app.inventory.productNames();
    await app.inventory.openProductByName(PRODUCTS.backpack.name);
    await app.details.expectLoaded();
    await app.details.backToProducts();
    await app.inventory.expectLoaded();
    // User যে ক্রমে রেখে গিয়েছিল, ফিরে এসে সেটাই পাওয়ার কথা
    await expect(app.inventory.activeSortLabel).toHaveText('Price (high to low)');
    expect(await app.inventory.productNames()).toEqual(before);
  });

  // TC-02.22 — cart ঘুরে Continue Shopping দিয়ে ফিরলেও filter থাকা উচিত
  test.fail('TC-02.22 | Defect check: the sort choice should survive Continue Shopping', async () => {
    await app.inventory.sortBy('za');
    const before = await app.inventory.productNames();
    await app.inventory.openCart();
    await app.cart.expectLoaded();
    await app.cart.continueShopping();
    await app.inventory.expectLoaded();
    await expect(app.inventory.activeSortLabel).toHaveText('Name (Z to A)');
    expect(await app.inventory.productNames()).toEqual(before);
  });

  // TC-02.23 — reload করলেও filter-এর পছন্দ থাকা উচিত
  test.fail('TC-02.23 | Defect check: the sort choice should survive a page reload', async ({ page }) => {
    await app.inventory.sortBy('lohi');
    const before = await app.inventory.productNames();
    await page.reload();
    await app.inventory.expectLoaded();
    await expect(app.inventory.activeSortLabel).toHaveText('Price (low to high)');
    expect(await app.inventory.productNames()).toEqual(before);
  });

  // TC-02.24 — All Items দিয়ে ফিরলে filter টিকে থাকে (এখানে ঠিকই থাকে)
  test('TC-02.24 | Positive: the sort choice survives All Items from the menu', async () => {
    await app.inventory.sortBy('hilo');
    const before = await app.inventory.productNames();
    await app.inventory.openMenu();
    await app.inventory.allItemsLink.click();
    await app.inventory.expectLoaded();
    // এই একটি পথে পছন্দ টিকে থাকে — বাকি তিনটিতে থাকে না, সেটাই অসামঞ্জস্য
    await expect(app.inventory.activeSortLabel).toHaveText('Price (high to low)');
    expect(await app.inventory.productNames()).toEqual(before);
  });
});
