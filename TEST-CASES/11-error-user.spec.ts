import { test, expect } from '@playwright/test';
import { App, USERS, PRODUCTS, CHECKOUT, TOTAL_PRODUCTS } from '../src';

/**
 * TC-11 | error_user — defect hunting suite
 * Login page-এ ঘোষিত ৬টি account-এর ৫ম টি। নাম থেকেই বোঝা যায়
 * এতে functional error রাখা আছে, কিন্তু কোথায় কোথায় তা ঘোষণা করা নেই —
 * তাই প্রতিটি core feature ধরে ধরে *সঠিক* behavior assert করা হয়েছে।
 * যেগুলো fail করে সেগুলোই আসল defect।
 */
test.describe('TC-11 | error_user defect checks', () => {
  // test.fail() = জানা defect, এখনো আছে বলে test fail করাই প্রত্যাশিত (CI সবুজ থাকে)।
  // Defect fix হলে test pass করবে, Playwright সেটাকে "expected to fail, but passed" বলে
  // লাল করবে — তখন test.fail() সরিয়ে সাধারণ test() করে দিতে হবে।
  let app: App;

  test.beforeEach(async ({ page }) => {
    app = new App(page);
    await app.loginAs(USERS.error.username, USERS.error.password);
    await app.inventory.expectLoaded();
  });

  // afterEach — cart reset করে logout, যাতে পরের test পরিষ্কার state পায়।
  test.afterEach(async () => {
    await app.inventory.safeCleanup();
  });

  // TC-11.1 — error_user login করে ছয়টি product দেখতে পায়
  test('TC-11.1 | Positive: error_user signs in and sees six products', async () => {
    await expect(app.inventory.items).toHaveCount(TOTAL_PRODUCTS);
  });

  // TC-11.2 — product-এর নাম আর price ঠিক আছে কিনা
  test('TC-11.2 | Positive: product names and prices are correct for error_user', async () => {
    // Catalog data এই account-এ ঠিকই থাকে, সমস্যা interaction-এ
    for (const product of Object.values(PRODUCTS)) {
      await expect(app.inventory.itemCard(product.name).locator('.inventory_item_price'))
        .toHaveText(`$${product.price}`);
    }
  });

  // TC-11.3 — ছয়টি image আলাদা হওয়া উচিত
  test('TC-11.3 | Defect check: every product image should be distinct', async () => {
    const sources = await app.inventory.itemImages.evaluateAll((imgs) =>
      imgs.map((img) => (img as HTMLImageElement).getAttribute('src')),
    );
    expect(new Set(sources).size, `একই image বারবার: ${[...new Set(sources)].join(', ')}`).toBe(TOTAL_PRODUCTS);
  });

  // TC-11.4 — cart-এ add করা কাজ করা উচিত
  test('TC-11.4 | Positive: adding to the cart works for error_user', async () => {
    await app.inventory.addItemToCart(PRODUCTS.backpack.name);
    await expect(app.inventory.cartBadge).toHaveText('1');
  });

  // TC-11.5 — Remove button cart থেকে item সরানো উচিত
  test.fail('TC-11.5 | Defect check: Remove should take the item out of the cart', async () => {
    await app.inventory.addItemToCart(PRODUCTS.backpack.name);
    await expect(app.inventory.cartBadge).toHaveText('1');
    await app.inventory.removeItemFromCart(PRODUCTS.backpack.name);
    // Remove-এর পর badge একদম থাকা উচিত নয়
    await expect(app.inventory.cartBadge).toHaveCount(0);
  });

  // TC-11.6 — sorting কাজ করা উচিত
  test.fail('TC-11.6 | Defect check: sorting Z to A should reorder the list', async () => {
    await app.inventory.sortBy('za');
    const names = await app.inventory.productNames();
    expect(names).toEqual([...names].sort((a, b) => b.localeCompare(a)));
  });

  // TC-11.7 — checkout-এর Last Name field টাইপ করা text রাখা উচিত
  test.fail('TC-11.7 | Defect check: the checkout Last Name field should keep typed text', async () => {
    await app.inventory.addItemToCart(PRODUCTS.backpack.name);
    await app.inventory.openCart();
    await app.cart.checkout();
    await app.checkoutInfo.fillInformation(CHECKOUT.firstName, CHECKOUT.lastName, CHECKOUT.postalCode);
    await expect(app.checkoutInfo.lastNameInput).toHaveValue(CHECKOUT.lastName);
  });

  // TC-11.8 — Finish চাপলে order complete হওয়া উচিত
  test.fail('TC-11.8 | Defect check: Finish should complete the order', async () => {
    await app.inventory.addItemToCart(PRODUCTS.bikeLight.name);
    await app.inventory.openCart();
    await app.cart.checkout();
    await app.checkoutInfo.submitInformation(CHECKOUT.firstName, CHECKOUT.lastName, CHECKOUT.postalCode);
    await app.checkoutOverview.expectLoaded();
    await app.checkoutOverview.finish();
    // Finish-এর পর confirmation page আসা উচিত
    await app.checkoutComplete.expectOrderComplete();
  });

  // TC-11.9 — cart page-এ add করা item দেখা যাওয়া উচিত
  test('TC-11.9 | Positive: the cart page lists what error_user added', async () => {
    await app.inventory.addItemsToCart([PRODUCTS.backpack.name, PRODUCTS.onesie.name]);
    await app.inventory.openCart();
    await app.cart.expectLoaded();
    await app.cart.expectItemCount(2);
  });
});
