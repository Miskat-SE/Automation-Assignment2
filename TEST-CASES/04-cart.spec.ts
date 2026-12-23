import { test, expect } from '@playwright/test';
import { App, PRODUCTS, ALL_PRODUCT_NAMES, TOTAL_PRODUCTS } from '../src';

/**
 * TC-04 | Cart module
 * Cart-এর item list, quantity, Continue Shopping, Checkout
 * আর খালি cart-এর boundary case এখানে যাচাই হয়।
 */
test.describe('TC-04 | Shopping Cart', () => {
  let app: App;

  test.beforeEach(async ({ page }) => {
    app = new App(page);
    await app.loginAsStandardUser();
  });

  // afterEach — cart-এর state localStorage-এ জমে থাকে, তাই reset করে logout.
  test.afterEach(async () => {
    await app.cart.safeCleanup();
  });

  // TC-04.1 — Positive: add করা item গুলো cart page-এ দেখা যায়
  test('TC-04.1 | Positive: added items appear on the cart page', async () => {
    await app.inventory.addItemsToCart([PRODUCTS.backpack.name, PRODUCTS.bikeLight.name]);
    await app.inventory.openCart();
    await app.cart.expectLoaded();
    await app.cart.expectItemCount(2);
    await app.cart.expectItemPresent(PRODUCTS.backpack.name);
    await app.cart.expectItemPresent(PRODUCTS.bikeLight.name);
  });

  // TC-04.2 — Positive: প্রতিটি item-এর quantity default 1
  test('TC-04.2 | Positive: every cart item defaults to quantity 1', async () => {
    await app.inventory.addItemsToCart([PRODUCTS.backpack.name, PRODUCTS.onesie.name]);
    await app.inventory.openCart();
    // allTextContents() auto-wait করে না, তাই আগে item render হওয়া নিশ্চিত করা হয়
    await app.cart.expectItemCount(2);
    const quantities = await app.cart.cartQuantities.allTextContents();
    expect(quantities.map((q) => q.trim())).toEqual(['1', '1']);
  });

  // TC-04.3 — Positive: cart page-এ price সঠিকভাবে দেখায়
  test('TC-04.3 | Positive: the cart page shows the correct price', async () => {
    await app.inventory.addItemToCart(PRODUCTS.fleeceJacket.name);
    await app.inventory.openCart();
    await expect(app.cart.cartItems.first().locator('.inventory_item_price'))
      .toHaveText(`$${PRODUCTS.fleeceJacket.price}`);
  });

  // TC-04.4 — Positive: cart page থেকে item remove করা যায়
  test('TC-04.4 | Positive: an item can be removed from the cart page', async () => {
    await app.inventory.addItemsToCart([PRODUCTS.backpack.name, PRODUCTS.bikeLight.name]);
    await app.inventory.openCart();
    await app.cart.removeItem(PRODUCTS.backpack.name);
    await app.cart.expectItemCount(1);
    await app.cart.expectItemAbsent(PRODUCTS.backpack.name);
    // Badge-ও কমে যেতে হবে
    await expect(app.cart.cartBadge).toHaveText('1');
  });

  // TC-04.5 — Boundary (min): খালি cart-এ কোনো item থাকে না
  test('TC-04.5 | Boundary (min): an empty cart holds no item', async () => {
    await app.inventory.openCart();
    await app.cart.expectLoaded();
    await app.cart.expectItemCount(0);
    await expect(app.cart.cartBadge).toHaveCount(0);
  });

  // TC-04.7 — Boundary (max): ছয়টি item-ই cart-এ জায়গা পায়
  test('TC-04.7 | Boundary (max): all six items fit in the cart', async () => {
    await app.inventory.addItemsToCart([...ALL_PRODUCT_NAMES]);
    await app.inventory.openCart();
    await app.cart.expectItemCount(TOTAL_PRODUCTS);
  });

  // TC-04.8 — Boundary (min): সব item remove করলে cart আবার খালি হয়
  test('TC-04.8 | Boundary (min): removing every item empties the cart again', async () => {
    await app.inventory.addItemsToCart([...ALL_PRODUCT_NAMES]);
    await app.inventory.openCart();
    for (const name of ALL_PRODUCT_NAMES) await app.cart.removeItem(name);
    await app.cart.expectItemCount(0);
    await expect(app.cart.cartBadge).toHaveCount(0);
  });

  // TC-04.9 — Positive: Continue Shopping inventory page-এ ফেরায়, cart অটুট থাকে
  test('TC-04.9 | Positive: Continue Shopping returns to inventory and keeps the cart', async () => {
    await app.inventory.addItemToCart(PRODUCTS.onesie.name);
    await app.inventory.openCart();
    await app.cart.continueShopping();
    await app.inventory.expectLoaded();
    await expect(app.inventory.cartBadge).toHaveText('1');
  });

  // TC-04.10 — Positive: cart-এর subtotal item price-এর যোগফলের সমান
  test('TC-04.10 | Positive: the cart subtotal equals the sum of the item prices', async () => {
    await app.inventory.addItemsToCart([PRODUCTS.backpack.name, PRODUCTS.bikeLight.name]);
    await app.inventory.openCart();
    // Price পড়ার আগে cart-এর row গুলো এসে গেছে কিনা নিশ্চিত করা হয়
    await app.cart.expectItemCount(2);
    const subtotal = await app.cart.itemsSubtotal();
    expect(subtotal).toBeCloseTo(PRODUCTS.backpack.price + PRODUCTS.bikeLight.price, 2);
  });

  // TC-04.11 — Positive: cart page-এর QTY আর Description column আছে
  test('TC-04.11 | Positive: the cart page shows the QTY and Description columns', async () => {
    await app.inventory.openCart();
    await expect(app.cart.qtyLabel).toHaveText('QTY');
    await expect(app.cart.descLabel).toHaveText('Description');
  });

  // TC-04.12 — Positive: cart-এ item-এর নামে click করলে details page খোলে
  test('TC-04.12 | Positive: an item name in the cart opens its details page', async () => {
    await app.inventory.addItemToCart(PRODUCTS.backpack.name);
    await app.inventory.openCart();
    await app.cart.cartItemNames.first().click();
    await app.details.expectLoaded();
    await expect(app.details.name).toHaveText(PRODUCTS.backpack.name);
  });

  // TC-04.13 — Positive: logout করে আবার login করলেও cart টিকে থাকে
  test('TC-04.13 | Positive: the cart survives a logout and a fresh login', async () => {
    await app.inventory.addItemToCart(PRODUCTS.backpack.name);
    await app.inventory.logout();
    await app.loginAsStandardUser();
    // SauceDemo cart-টা session-এর পরেও রেখে দেয়
    await expect(app.inventory.cartBadge).toHaveText('1');
  });
});
