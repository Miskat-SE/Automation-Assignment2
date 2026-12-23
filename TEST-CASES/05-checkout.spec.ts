import { test, expect } from '@playwright/test';
import { App, PRODUCTS, ALL_PRODUCT_NAMES, CHECKOUT, BOUNDARY, TAX_RATE, TOTAL_PRODUCTS, ORDER_INFO } from '../src';

/**
 * TC-05 | Checkout module — পুরো order flow.
 * Step one-এর form validation (negative + boundary),
 * step two-এর price calculation আর complete page এখানে যাচাই হয়।
 */
test.describe('TC-05 | Checkout', () => {
  let app: App;

  test.beforeEach(async ({ page }) => {
    app = new App(page);
    await app.loginAsStandardUser();
  });

  // afterEach — cart-এর state localStorage-এ জমে থাকে, তাই reset করে logout.
  test.afterEach(async () => {
    await app.cart.safeCleanup();
  });

  // TC-05.1 — Positive: end-to-end order সফলভাবে শেষ হয়
  test('TC-05.1 | Positive: an end to end order completes successfully', async () => {
    await app.inventory.addItemToCart(PRODUCTS.backpack.name);
    await app.inventory.openCart();
    await app.cart.checkout();
    await app.checkoutInfo.submitInformation(CHECKOUT.firstName, CHECKOUT.lastName, CHECKOUT.postalCode);
    await app.checkoutOverview.expectLoaded();
    await app.checkoutOverview.finish();
    await app.checkoutComplete.expectOrderComplete();
  });

  // TC-05.2 — Positive: order শেষ হলে cart badge খালি হয়ে যায়
  test('TC-05.2 | Positive: the cart badge is cleared once the order is placed', async () => {
    await app.goToOverviewWith([PRODUCTS.bikeLight.name]);
    await app.checkoutOverview.finish();
    await app.checkoutComplete.expectOrderComplete();
    await expect(app.checkoutComplete.cartBadge).toHaveCount(0);
  });

  // TC-05.3 — Positive: Back Home বোতাম inventory page-এ ফেরায়
  test('TC-05.3 | Positive: Back Home returns to the inventory page', async () => {
    await app.goToOverviewWith([PRODUCTS.bikeLight.name]);
    await app.checkoutOverview.finish();
    await app.checkoutComplete.backHome();
    await app.inventory.expectLoaded();
  });

  // TC-05.4 — Negative: তিনটি field খালি রেখে Continue দিলে First Name error
  test('TC-05.4 | Negative: Continue with three empty fields shows the First Name error', async () => {
    await app.inventory.addItemToCart(PRODUCTS.backpack.name);
    await app.inventory.openCart();
    await app.cart.checkout();
    await app.checkoutInfo.continue();
    await app.checkoutInfo.expectErrorMessage('First Name is required');
  });

  // TC-05.5 — Negative: শুধু first name দিলে Last Name error
  test('TC-05.5 | Negative: only a first name shows the Last Name error', async () => {
    await app.inventory.addItemToCart(PRODUCTS.backpack.name);
    await app.inventory.openCart();
    await app.cart.checkout();
    await app.checkoutInfo.fillInformation(CHECKOUT.firstName, '', '');
    await app.checkoutInfo.continue();
    await app.checkoutInfo.expectErrorMessage('Last Name is required');
  });

  // TC-05.6 — Negative: postal code ছাড়া Continue দিলে error
  test('TC-05.6 | Negative: a missing postal code shows the Postal Code error', async () => {
    await app.inventory.addItemToCart(PRODUCTS.backpack.name);
    await app.inventory.openCart();
    await app.cart.checkout();
    await app.checkoutInfo.fillInformation(CHECKOUT.firstName, CHECKOUT.lastName, '');
    await app.checkoutInfo.continue();
    await app.checkoutInfo.expectErrorMessage('Postal Code is required');
  });

  // TC-05.7 — Boundary: এক character নাম আর এক digit postal code accept হয়
  test('TC-05.7 | Boundary: one character names and a one digit postal code are accepted', async () => {
    await app.inventory.addItemToCart(PRODUCTS.backpack.name);
    await app.inventory.openCart();
    await app.cart.checkout();
    // সবচেয়ে ছোট valid input — lower boundary
    await app.checkoutInfo.submitInformation(
      BOUNDARY.singleChar,
      BOUNDARY.singleChar,
      BOUNDARY.singleDigitPostal,
    );
    await app.checkoutOverview.expectLoaded();
  });

  // TC-05.8 — Boundary: ২৫৬ character input-এও form ভাঙে না
  test('TC-05.8 | Boundary: 256 character input does not break the form', async () => {
    await app.inventory.addItemToCart(PRODUCTS.backpack.name);
    await app.inventory.openCart();
    await app.cart.checkout();
    // Upper boundary — SauceDemo-তে max length নেই, তাই accept হওয়াই expected
    await app.checkoutInfo.submitInformation(BOUNDARY.longString, BOUNDARY.longString, BOUNDARY.longString);
    await app.checkoutOverview.expectLoaded();
  });

  // TC-05.9 — Boundary: শুধু space দেওয়া first name accept হয়ে যায় (defect)
  test('TC-05.9 | Boundary: a whitespace only first name is accepted', async () => {
    await app.inventory.addItemToCart(PRODUCTS.backpack.name);
    await app.inventory.openCart();
    await app.cart.checkout();
    await app.checkoutInfo.fillInformation(BOUNDARY.whitespace, CHECKOUT.lastName, CHECKOUT.postalCode);
    await app.checkoutInfo.continue();
    // Trim validation নেই, তাই শুধু space-ও পার হয়ে যায় — defect হিসেবে report করা
    await app.checkoutOverview.expectLoaded();
  });

  // TC-05.10 — Negative: special character দেওয়া নাম crash করায় না
  test('TC-05.10 | Negative: special characters in the name do not break checkout', async () => {
    await app.inventory.addItemToCart(PRODUCTS.backpack.name);
    await app.inventory.openCart();
    await app.cart.checkout();
    await app.checkoutInfo.submitInformation(BOUNDARY.specialChars, BOUNDARY.specialChars, '1207');
    await app.checkoutOverview.expectLoaded();
  });

  // TC-05.11 — Positive: overview page-এ cart-এর সব item দেখা যায়
  test('TC-05.11 | Positive: the overview page lists every cart item', async () => {
    await app.goToOverviewWith([PRODUCTS.backpack.name, PRODUCTS.onesie.name]);
    await expect(app.checkoutOverview.cartItems).toHaveCount(2);
    await expect(app.checkoutOverview.paymentInfo).not.toBeEmpty();
    await expect(app.checkoutOverview.shippingInfo).not.toBeEmpty();
  });

  // TC-05.12 — Positive: subtotal = item price-গুলোর যোগফল
  test('TC-05.12 | Positive: the subtotal equals the sum of the item prices', async () => {
    await app.goToOverviewWith([PRODUCTS.backpack.name, PRODUCTS.bikeLight.name]);
    const subtotal = await app.checkoutOverview.subtotal();
    expect(subtotal).toBeCloseTo(PRODUCTS.backpack.price + PRODUCTS.bikeLight.price, 2);
  });

  // TC-05.13 — Positive: tax = subtotal-এর ৮% (২ দশমিক পর্যন্ত)
  test('TC-05.13 | Positive: the tax is 8% of the subtotal', async () => {
    await app.goToOverviewWith([PRODUCTS.backpack.name]);
    const subtotal = await app.checkoutOverview.subtotal();
    const tax = await app.checkoutOverview.tax();
    expect(tax).toBeCloseTo(Number((subtotal * TAX_RATE).toFixed(2)), 2);
  });

  // TC-05.14 — Positive: total = subtotal + tax
  test('TC-05.14 | Positive: the total equals subtotal plus tax', async () => {
    await app.goToOverviewWith([PRODUCTS.fleeceJacket.name, PRODUCTS.redTshirt.name]);
    const subtotal = await app.checkoutOverview.subtotal();
    const tax = await app.checkoutOverview.tax();
    const total = await app.checkoutOverview.total();
    expect(total).toBeCloseTo(subtotal + tax, 2);
  });

  // TC-05.15 — Boundary (max): ছয়টি item-এর total calculation সঠিক
  test('TC-05.15 | Boundary (max): the totals are correct for all six items', async () => {
    await app.goToOverviewWith([...ALL_PRODUCT_NAMES]);
    await expect(app.checkoutOverview.cartItems).toHaveCount(TOTAL_PRODUCTS);
    const expectedSubtotal = Object.values(PRODUCTS).reduce((sum, p) => sum + p.price, 0);
    const subtotal = await app.checkoutOverview.subtotal();
    const total = await app.checkoutOverview.total();
    expect(subtotal).toBeCloseTo(expectedSubtotal, 2);
    expect(total).toBeCloseTo(subtotal + Number((subtotal * TAX_RATE).toFixed(2)), 2);
  });

  // TC-05.16 — Positive: step one-এর Cancel cart page-এ ফেরায়
  test('TC-05.16 | Positive: Cancel on step one returns to the cart', async () => {
    await app.inventory.addItemToCart(PRODUCTS.backpack.name);
    await app.inventory.openCart();
    await app.cart.checkout();
    await app.checkoutInfo.cancel();
    await app.cart.expectLoaded();
  });

  // TC-05.17 — Positive: step two-এর Cancel inventory page-এ ফেরায়
  test('TC-05.17 | Positive: Cancel on step two returns to the inventory page', async () => {
    await app.goToOverviewWith([PRODUCTS.backpack.name]);
    await app.checkoutOverview.cancel();
    await app.inventory.expectLoaded();
    // Cancel করলে cart-এর item থেকে যায়, order হয় না
    await expect(app.inventory.cartBadge).toHaveText('1');
  });

  // TC-05.18 — Boundary (min): খালি cart নিয়েও order complete হয়ে যায় (defect)
  test('TC-05.18 | Boundary (min): an order completes with an empty cart', async () => {
    await app.inventory.openCart();
    await app.cart.expectItemCount(0);
    await app.cart.checkout();
    await app.checkoutInfo.submitInformation(CHECKOUT.firstName, CHECKOUT.lastName, CHECKOUT.postalCode);
    await app.checkoutOverview.finish();
    // কোনো item ছাড়াই "Thank you for your order" আসে — defect হিসেবে report করা
    await app.checkoutComplete.expectOrderComplete();
  });

  // TC-05.19 — Negative: step two bypass করে সোজা complete page-এ যাওয়া যায় (defect)
  test('TC-05.19 | Negative: the complete page can be reached by URL, skipping the flow', async ({ page }) => {
    await app.inventory.addItemToCart(PRODUCTS.backpack.name);
    // URL দিয়ে সরাসরি শেষ page-এ ঢোকা — flow guard আছে কিনা পরীক্ষা
    await page.goto('/checkout-complete.html');
    await expect(page).toHaveURL(/checkout-complete\.html/);
    await expect(app.checkoutComplete.completeHeader).toContainText('Thank you for your order');
  });

  // TC-05.20 — Positive: overview page-এ payment card আর shipping পদ্ধতি দেখায়
  test('TC-05.20 | Positive: the overview shows the payment card and the shipping method', async () => {
    await app.goToOverviewWith([PRODUCTS.backpack.name]);
    await expect(app.checkoutOverview.paymentInfo).toHaveText(ORDER_INFO.payment);
    await expect(app.checkoutOverview.shippingInfo).toHaveText(ORDER_INFO.shipping);
  });
});
