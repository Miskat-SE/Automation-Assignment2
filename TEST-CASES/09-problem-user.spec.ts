import { test, expect } from '@playwright/test';
import { App, USERS, PRODUCTS, CHECKOUT } from '../src';

/**
 * TC-09 | problem_user — defect hunting suite.
 * SauceDemo ইচ্ছাকৃতভাবে এই account-এ কিছু bug রেখেছে।
 * এই test গুলো সঠিক (expected) behavior assert করে, তাই যেগুলো fail করে
 * সেগুলোই আসল defect — report-এ defect হিসেবে তোলা হয়েছে।
 */
test.describe('TC-09 | problem_user defect checks', () => {
  // test.fail() = জানা defect, এখনো আছে বলে test fail করাই প্রত্যাশিত (CI সবুজ থাকে)।
  // Defect fix হলে test pass করবে, Playwright সেটাকে "expected to fail, but passed" বলে
  // লাল করবে — তখন test.fail() সরিয়ে সাধারণ test() করে দিতে হবে।
  let app: App;

  test.beforeEach(async ({ page }) => {
    app = new App(page);
    await app.loginAs(USERS.problem.username, USERS.problem.password);
    await app.inventory.expectLoaded();
  });

  // afterEach — cart reset করে logout, যাতে পরের test পরিষ্কার state পায়।
  test.afterEach(async () => {
    await app.inventory.safeCleanup();
  });

  // TC-09.1 — problem_user login করতে পারে
  test('TC-09.1 | Positive: problem_user can sign in and sees six products', async () => {
    // Login নিজে ঠিকই আছে — সমস্যা login-এর পরের screen গুলোতে
    await app.inventory.expectLoaded();
    await expect(app.inventory.items).toHaveCount(6);
  });

  // TC-09.2 — প্রতিটি product-এর image আলাদা হওয়া উচিত
  test.fail('TC-09.2 | Defect check: every product image should be distinct', async () => {
    const sources = await app.inventory.itemImages.evaluateAll((imgs) =>
      imgs.map((img) => (img as HTMLImageElement).getAttribute('src')),
    );
    const unique = new Set(sources);
    // ৬টি product-এর ৬টি আলাদা image থাকা উচিত
    expect(unique.size, `একই image বারবার এসেছে: ${[...unique].join(', ')}`).toBe(6);
  });

  // TC-09.3 — Remove button cart থেকে item সরানো উচিত
  test.fail('TC-09.3 | Defect check: Remove should take the item out of the cart', async () => {
    await app.inventory.addItemToCart(PRODUCTS.backpack.name);
    await expect(app.inventory.cartBadge).toHaveText('1');
    await app.inventory.removeItemFromCart(PRODUCTS.backpack.name);
    // Remove-এর পর badge একদম থাকা উচিত নয়
    await expect(app.inventory.cartBadge).toHaveCount(0);
  });

  // TC-09.4 — Sorting (Z to A) problem_user-এর জন্যও কাজ করা উচিত
  test.fail('TC-09.4 | Defect check: sorting Z to A should work for problem_user too', async () => {
    await app.inventory.sortBy('za');
    const names = await app.inventory.productNames();
    expect(names).toEqual([...names].sort((a, b) => b.localeCompare(a)));
  });

  // TC-09.5 — Checkout-এর Last Name field টাইপ করা text রাখা উচিত
  test.fail('TC-09.5 | Defect check: the checkout Last Name field should keep typed text', async () => {
    await app.inventory.addItemToCart(PRODUCTS.backpack.name);
    await app.inventory.openCart();
    await app.cart.checkout();
    await app.checkoutInfo.fillInformation(CHECKOUT.firstName, CHECKOUT.lastName, CHECKOUT.postalCode);
    // যা টাইপ করা হলো, field-এ সেটাই থাকা উচিত
    await expect(app.checkoutInfo.lastNameInput).toHaveValue(CHECKOUT.lastName);
  });

  // TC-09.6 — problem_user-ও order শেষ করতে পারা উচিত
  test.fail('TC-09.6 | Defect check: problem_user should be able to finish an order', async () => {
    await app.inventory.addItemToCart(PRODUCTS.bikeLight.name);
    await app.inventory.openCart();
    await app.cart.checkout();
    await app.checkoutInfo.submitInformation(CHECKOUT.firstName, CHECKOUT.lastName, CHECKOUT.postalCode);
    await app.checkoutOverview.expectLoaded();
    await app.checkoutOverview.finish();
    await app.checkoutComplete.expectOrderComplete();
  });

  // TC-09.7 — product details page-এ সঠিক product-ই খোলা উচিত
  test.fail('TC-09.7 | Defect check: the details page should open the product that was clicked', async () => {
    await app.inventory.openProductByName(PRODUCTS.onesie.name);
    await app.details.expectLoaded();
    await expect(app.details.name).toHaveText(PRODUCTS.onesie.name);
  });
});
