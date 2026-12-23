import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { App, PRODUCTS, CHECKOUT } from '../src';

/**
 * TC-15 | Accessibility (non-functional)
 * axe-core দিয়ে WCAG 2.1 A/AA rule scan, আর keyboard দিয়ে চালানো যায় কিনা।
 * Critical বা serious violation থাকলে fail — এগুলো সরাসরি user-কে আটকে দেয়।
 */
const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

/** Page scan করে critical/serious violation গুলোর সংক্ষিপ্ত list ফেরত দেয়. */
async function blockingViolations(page: Page, label: string): Promise<string[]> {
  const result = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  return result.violations
    .filter((v) => v.impact === 'critical' || v.impact === 'serious')
    .map((v) => `${label}: ${v.id} (${v.impact}, ${v.nodes.length} element)`);
}

test.describe('TC-15 | Accessibility', () => {
  // test.fail() = জানা defect, এখনো আছে বলে test fail করাই প্রত্যাশিত (CI সবুজ থাকে)।
  // Defect fix হলে test pass করবে, Playwright সেটাকে "expected to fail, but passed" বলে
  // লাল করবে — তখন test.fail() সরিয়ে সাধারণ test() করে দিতে হবে।
  let app: App;

  test.beforeEach(async ({ page }) => {
    app = new App(page);
  });

  test.afterEach(async () => {
    await app.inventory.safeCleanup();
  });

  // TC-15.1 — Positive: login page-এ কোনো critical/serious WCAG violation নেই
  test('TC-15.1 | Positive: the login page has no critical or serious WCAG violations', async ({ page }) => {
    await app.login.goto();
    expect(await blockingViolations(page, 'login')).toEqual([]);
  });

  // TC-15.2 — Positive: shopping page গুলোতে (products, details, cart) violation নেই
  test('TC-15.2 | Positive: products, details and cart pages have no critical or serious violations', async ({ page }) => {
    await app.loginAsStandardUser();
    const found = await blockingViolations(page, 'products');
    await app.inventory.openProductByName(PRODUCTS.backpack.name);
    found.push(...(await blockingViolations(page, 'details')));
    await app.details.addToCart();
    await app.inventory.openCart();
    found.push(...(await blockingViolations(page, 'cart')));
    expect(found).toEqual([]);
  });

  // TC-15.3 — Positive: checkout-এর তিনটি page-এ violation নেই
  test('TC-15.3 | Positive: the three checkout pages have no critical or serious violations', async ({ page }) => {
    await app.loginAsStandardUser();
    await app.inventory.addItemToCart(PRODUCTS.backpack.name);
    await app.inventory.openCart();
    await app.cart.checkout();
    const found = await blockingViolations(page, 'checkout information');
    await app.checkoutInfo.submitInformation(CHECKOUT.firstName, CHECKOUT.lastName, CHECKOUT.postalCode);
    found.push(...(await blockingViolations(page, 'checkout overview')));
    await app.checkoutOverview.finish();
    found.push(...(await blockingViolations(page, 'checkout complete')));
    expect(found).toEqual([]);
  });

  // TC-15.4 — Positive: Tab key দিয়ে login form-এর field গুলো সঠিক ক্রমে আসে
  test('TC-15.4 | Positive: Tab moves through username, password and Login in order', async ({ page }) => {
    await app.login.goto();
    // প্রথম field থেকে শুরু — তারপর শুধু Tab দিয়ে এগোনো
    await app.login.usernameInput.focus();
    const order: (string | undefined)[] = [await page.evaluate(() => document.activeElement?.id)];
    for (let i = 0; i < 2; i++) {
      await page.keyboard.press('Tab');
      order.push(await page.evaluate(() => document.activeElement?.id));
    }
    expect(order).toEqual(['user-name', 'password', 'login-button']);
  });

  // TC-15.5 — Positive: mouse ছাড়া শুধু keyboard দিয়ে login ও product add করা যায়
  test('TC-15.5 | Positive: a user can sign in and add a product with the keyboard only', async ({ page }) => {
    await app.login.goto();
    await app.login.usernameInput.focus();
    await page.keyboard.type('standard_user');
    await page.keyboard.press('Tab');
    await page.keyboard.type('secret_sauce');
    await page.keyboard.press('Enter');
    await app.inventory.expectLoaded();
    // প্রথম "Add to cart" button-এ focus দিয়ে Enter — button keyboard-operable কিনা
    const addButton = page.locator('[data-test^="add-to-cart"]').first();
    await addButton.focus();
    await page.keyboard.press('Enter');
    await expect(app.inventory.cartBadge).toHaveText('1');
  });

  // TC-15.6 — Defect check: প্রতিটি page-এ একটি level-one heading (h1) থাকা উচিত
  test.fail('TC-15.6 | Defect check: every page should have a level-one heading', async ({ page }) => {
    // Screen reader user h1 দিয়ে page-এর মূল বিষয় খোঁজে (axe rule page-has-heading-one)
    const missing: string[] = [];
    await app.login.goto();
    if ((await page.locator('h1').count()) === 0) missing.push('login');
    await app.login.login('standard_user', 'secret_sauce');
    await app.inventory.expectLoaded();
    if ((await page.locator('h1').count()) === 0) missing.push('products');
    await app.inventory.openCart();
    if ((await page.locator('h1').count()) === 0) missing.push('cart');
    expect(missing, `h1 নেই: ${missing.join(', ')}`).toEqual([]);
  });
});
