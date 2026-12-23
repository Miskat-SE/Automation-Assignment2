import { test, expect } from '@playwright/test';
import { App, PROTECTED_ROUTES, USERS, PRODUCTS } from '../src';

/**
 * TC-08 | Session ও access control
 * Login ছাড়া protected page-এ ঢোকা যায় কিনা — negative/security oriented test.
 * SauceDemo-তে কিছু route guard নেই, সেগুলো defect হিসেবে report করা হয়েছে।
 */
test.describe('TC-08 | Session & Access Control', () => {
  let app: App;

  test.beforeEach(async ({ page }) => {
    app = new App(page);
    // এই suite-এ login ছাড়াই শুরু হয়, তাই শুধু App object তৈরি করা হয়
    await app.openPage('/');
  });

  test.afterEach(async ({ page }) => {
    // Login হয়ে থাকলে session পরিষ্কার করে দেওয়া হয়
    if (page.url().includes('/inventory.html')) {
      await app.inventory.logout().catch(() => undefined);
    }
  });

  // TC-08.3 — Negative: সব protected route guard করা আছে কিনা
  test('TC-08.3 | Negative: every protected route is guarded', async ({ page }) => {
    // প্রতিটি route আলাদা করে পরীক্ষা করা হয়, কোনটা unguarded সেটা জানার জন্য।
    // Redirect-টা client-side JS দিয়ে হয়, তাই goto()-এর পরে waitForURL দরকার।
    const unguarded: string[] = [];
    for (const route of PROTECTED_ROUTES) {
      await page.goto(route);
      try {
        await page.waitForURL('https://www.saucedemo.com/', { timeout: 5_000 });
        // Redirect-এর সাথে user-কে কারণটাও জানাতে হবে
        await expect(app.login.errorMessage).toContainText(/you can only access/i, { timeout: 5_000 });
      } catch {
        unguarded.push(route);
      }
    }
    expect(unguarded, `guard বা error message নেই এই route গুলোতে: ${unguarded.join(', ')}`).toEqual([]);
  });

  // TC-08.4 — Positive: login-এর পর page reload করলেও session থাকে
  test('TC-08.4 | Positive: the session survives a page reload', async ({ page }) => {
    await app.login.login(USERS.standard.username, USERS.standard.password);
    await app.inventory.expectLoaded();
    await page.reload();
    await app.inventory.expectLoaded();
  });

  // TC-08.5 — Positive: login-এর পর সব protected page open হয়
  test('TC-08.5 | Positive: every protected page opens after a login', async ({ page }) => {
    await app.login.login(USERS.standard.username, USERS.standard.password);
    await app.inventory.expectLoaded();
    await page.goto('/cart.html');
    await app.cart.expectLoaded();
    await page.goto('/inventory-item.html?id=4');
    await app.details.expectLoaded();
  });

  // TC-08.6 — Negative: logout-এর পর protected page আবার block হয়
  test('TC-08.6 | Negative: a protected page is blocked again after logout', async ({ page }) => {
    await app.login.login(USERS.standard.username, USERS.standard.password);
    await app.inventory.expectLoaded();
    await app.inventory.logout();
    await page.goto('/cart.html');
    await app.login.expectErrorMessage(/you can only access/i);
  });

  // TC-08.7 — Negative: অস্তিত্বহীন URL দিলে app ভেঙে পড়ে না
  test('TC-08.7 | Negative: an unknown URL does not break the app', async ({ page }) => {
    const response = await page.goto('/this-page-does-not-exist.html');
    // 404 হলেও browser crash করবে না — resilience check
    expect(response?.status()).toBeGreaterThanOrEqual(400);
  });

});
