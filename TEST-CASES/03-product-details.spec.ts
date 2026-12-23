import { test, expect } from '@playwright/test';
import { App, PRODUCTS } from '../src';

/**
 * TC-03 | Product details module
 * Product name আর image — দুটো entry point থেকেই details page খোলে,
 * সেখান থেকে add/remove আর Back to products কাজ করে কিনা দেখা হয়।
 */
test.describe('TC-03 | Product Details', () => {
  let app: App;

  test.beforeEach(async ({ page }) => {
    app = new App(page);
    await app.loginAsStandardUser();
  });

  // afterEach — cart reset করে logout, যাতে পরের test পরিষ্কার state পায়।
  test.afterEach(async () => {
    await app.inventory.safeCleanup();
  });

  // TC-03.1 — Positive: product name-এ click করলে details page খোলে
  test('TC-03.1 | Positive: clicking a product name opens its details page', async () => {
    await app.inventory.openProductByName(PRODUCTS.backpack.name);
    await app.details.expectLoaded();
    await app.details.expectProduct(PRODUCTS.backpack.name, `$${PRODUCTS.backpack.price}`);
  });

  // TC-03.2 — Positive: product image-এ click করলেও একই details page খোলে
  test('TC-03.2 | Positive: clicking a product image opens the same details page', async () => {
    await app.inventory.openProductByImage(PRODUCTS.fleeceJacket.name);
    await app.details.expectLoaded();
    await app.details.expectProduct(PRODUCTS.fleeceJacket.name, `$${PRODUCTS.fleeceJacket.price}`);
  });

  // TC-03.3 — Positive: details page থেকে cart-এ add করা যায়
  test('TC-03.3 | Positive: a product can be added to the cart from its details page', async () => {
    await app.inventory.openProductByName(PRODUCTS.onesie.name);
    await app.details.addToCart();
    await expect(app.details.cartBadge).toHaveText('1');
    await expect(app.details.removeButton).toBeVisible();
  });

  // TC-03.4 — Positive: details page থেকে remove করা যায়
  test('TC-03.4 | Positive: a product can be removed from its details page', async () => {
    await app.inventory.openProductByName(PRODUCTS.onesie.name);
    await app.details.addToCart();
    await app.details.removeFromCart();
    await expect(app.details.cartBadge).toHaveCount(0);
    await expect(app.details.addToCartButton).toBeVisible();
  });

  // TC-03.5 — Positive: details-এ add করা item inventory page-এও Remove দেখায়
  test('TC-03.5 | Positive: a details page add is reflected on the inventory page', async () => {
    await app.inventory.openProductByName(PRODUCTS.boltTshirt.name);
    await app.details.addToCart();
    await app.details.backToProducts();
    await app.inventory.expectLoaded();
    // দুই page-এর state sync থাকতে হবে
    expect(await app.inventory.buttonTextFor(PRODUCTS.boltTshirt.name)).toBe('Remove');
  });

  // TC-03.6 — Positive: Back to products বোতাম inventory page-এ ফেরায়
  test('TC-03.6 | Positive: Back to products returns to the inventory page', async () => {
    await app.inventory.openProductByName(PRODUCTS.redTshirt.name);
    await app.details.backToProducts();
    await app.inventory.expectLoaded();
  });

  // TC-03.7 — Boundary: সবচেয়ে কম দামের product (Onesie, $7.99)
  test('TC-03.7 | Boundary: the cheapest product, Onesie at $7.99', async () => {
    await app.inventory.openProductByName(PRODUCTS.onesie.name);
    await app.details.expectProduct(PRODUCTS.onesie.name, '$7.99');
  });

  // TC-03.8 — Boundary: সবচেয়ে বেশি দামের product (Fleece Jacket, $49.99)
  test('TC-03.8 | Boundary: the most expensive product, Fleece Jacket at $49.99', async () => {
    await app.inventory.openProductByName(PRODUCTS.fleeceJacket.name);
    await app.details.expectProduct(PRODUCTS.fleeceJacket.name, '$49.99');
  });

  // TC-03.9 — Negative: অস্তিত্বহীন product id দিলে ITEM NOT FOUND দেখায়
  test('TC-03.9 | Negative: an unknown product id shows ITEM NOT FOUND', async ({ page }) => {
    // id=999 বলে কোনো product নেই — invalid input boundary
    await page.goto('/inventory-item.html?id=999');
    // Page crash না করে placeholder দেখায়, Back to products কাজ করে
    await app.details.expectItemNotFound();
    await app.details.backToProducts();
    await app.inventory.expectLoaded();
  });

  // TC-03.10 — Negative: id ছাড়া details URL ঢুকলেও ITEM NOT FOUND
  test('TC-03.10 | Negative: the details URL without an id shows ITEM NOT FOUND', async ({ page }) => {
    await page.goto('/inventory-item.html');
    await app.details.expectItemNotFound();
  });
});
