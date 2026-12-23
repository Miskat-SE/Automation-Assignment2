import { test, expect } from '@playwright/test';

/**
 * TC-10 | Record & Replay
 * ------------------------------------------------------------------
 * এই file-টি Playwright-এর codegen (Record) দিয়ে তোলা script.
 * Record করার command:
 *
 *     npx playwright codegen https://www.saucedemo.com/ --target=playwright-test
 *
 * Browser-এ হাতে হাতে পুরো flow একবার করা হয় → Playwright Inspector
 * যে code generate করে সেটাই নিচে রাখা হয়েছে, locator গুলো যেমন ছিল তেমন।
 * তাই এখানে ইচ্ছে করেই POM ব্যবহার করা হয়নি — recorded script-এর
 * আসল চেহারা বোঝা যাবে। Replay করার command:
 *
 *     npx playwright test TEST-CASES/10-record-and-replay.spec.ts --headed
 * ------------------------------------------------------------------
 */
test.describe('TC-10 | Record & Replay (codegen script)', () => {
  // beforeEach — recorded script-ও প্রতিবার login page থেকেই replay হয়।
  test.beforeEach(async ({ page }) => {
    await page.goto('https://www.saucedemo.com/');
  });

  // afterEach — replay শেষে app state reset করে session বন্ধ করা হয়।
  test.afterEach(async ({ page }) => {
    if (page.url().includes('saucedemo.com') && !page.url().endsWith('saucedemo.com/')) {
      await page.locator('#react-burger-menu-btn').click().catch(() => undefined);
      await page.locator('#reset_sidebar_link').click().catch(() => undefined);
      await page.locator('#logout_sidebar_link').click().catch(() => undefined);
    }
  });

  // TC-10.1 — Recorded flow: login → add to cart → checkout → finish
  test('TC-10.1 | Recorded flow: login, add to cart, checkout and finish', async ({ page }) => {
    // ---- Recorded steps (codegen output) ----
    await page.locator('[data-test="username"]').click();
    await page.locator('[data-test="username"]').fill('standard_user');
    await page.locator('[data-test="password"]').click();
    await page.locator('[data-test="password"]').fill('secret_sauce');
    await page.locator('[data-test="login-button"]').click();

    await page.locator('[data-test="add-to-cart-sauce-labs-backpack"]').click();
    await page.locator('[data-test="add-to-cart-sauce-labs-bike-light"]').click();
    await page.locator('[data-test="shopping-cart-link"]').click();

    await page.locator('[data-test="checkout"]').click();
    await page.locator('[data-test="firstName"]').fill('Jannatul');
    await page.locator('[data-test="lastName"]').fill('Miskat');
    await page.locator('[data-test="postalCode"]').fill('1207');
    await page.locator('[data-test="continue"]').click();
    await page.locator('[data-test="finish"]').click();

    // ---- Recording-এর পর হাতে যোগ করা assertion ----
    await expect(page.locator('[data-test="complete-header"]')).toHaveText('Thank you for your order!');
    await expect(page).toHaveURL(/checkout-complete\.html/);
  });

  // TC-10.2 — Recorded flow: remove item from cart
  test('TC-10.2 | Recorded flow: remove an item from the cart', async ({ page }) => {
    // ---- Recorded steps ----
    await page.locator('[data-test="username"]').fill('standard_user');
    await page.locator('[data-test="password"]').fill('secret_sauce');
    await page.locator('[data-test="login-button"]').click();

    await page.locator('[data-test="add-to-cart-sauce-labs-onesie"]').click();
    await page.locator('[data-test="shopping-cart-link"]').click();
    await page.locator('[data-test="remove-sauce-labs-onesie"]').click();

    // ---- Assertion ----
    await expect(page.locator('.cart_item')).toHaveCount(0);
    await expect(page.locator('.shopping_cart_badge')).toHaveCount(0);
  });

  // TC-10.3 — Recorded flow: sort by price high to low
  test('TC-10.3 | Recorded flow: sort by price high to low', async ({ page }) => {
    // ---- Recorded steps ----
    await page.locator('[data-test="username"]').fill('standard_user');
    await page.locator('[data-test="password"]').fill('secret_sauce');
    await page.locator('[data-test="login-button"]').click();
    await page.locator('[data-test="product-sort-container"]').selectOption('hilo');

    // ---- Assertion ----
    await expect(page.locator('.inventory_item_price').first()).toHaveText('$49.99');
    await expect(page.locator('.active_option')).toHaveText('Price (high to low)');
  });
});
