import { test, expect } from '@playwright/test';
import { App, USERS, PRODUCTS, CHECKOUT, PERF_LIMITS } from '../src';

/**
 * TC-14 | Performance (non-functional)
 * Page load আর response time নির্দিষ্ট সীমার মধ্যে আছে কিনা।
 * সীমাগুলো test-data.ts-এর PERF_LIMITS-এ — public site বলে উদার রাখা হয়েছে।
 * performance_glitch_user ইচ্ছে করেই ধীর, তাই তার জন্য আলাদা boundary।
 */
test.describe('TC-14 | Performance', () => {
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

  /** Login click থেকে Products page পর্যন্ত কত ms লাগে. */
  async function timedLogin(username: string): Promise<number> {
    await app.login.goto();
    const started = Date.now();
    await app.login.login(username, USERS.standard.password);
    await app.inventory.expectLoaded();
    return Date.now() - started;
  }

  // TC-14.1 — Positive: login page নির্ধারিত সময়ের মধ্যে load হয়
  test('TC-14.1 | Positive: the login page loads within 3 seconds', async ({ page }) => {
    await page.goto('/');
    // Browser-এর নিজের Navigation Timing — network সহ আসল load সময়
    const domReady = await page.evaluate(() => {
      const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      return nav.domContentLoadedEventEnd;
    });
    expect(domReady).toBeLessThan(PERF_LIMITS.pageLoad);
  });

  // TC-14.2 — Positive: standard_user-এর login দ্রুত শেষ হয়
  test('TC-14.2 | Positive: standard_user reaches the Products page within 3 seconds', async () => {
    const elapsed = await timedLogin(USERS.standard.username);
    expect(elapsed).toBeLessThan(PERF_LIMITS.login);
  });

  // TC-14.3 — Positive: order flow-এর প্রতিটি page বদল নির্ধারিত সময়ের মধ্যে হয়
  test('TC-14.3 | Positive: every step of the order flow responds within 3 seconds', async () => {
    await timedLogin(USERS.standard.username);
    const steps: [string, () => Promise<void>][] = [
      ['open cart', async () => { await app.inventory.addItemToCart(PRODUCTS.backpack.name); await app.inventory.openCart(); await app.cart.expectLoaded(); }],
      ['checkout step one', async () => { await app.cart.checkout(); await app.checkoutInfo.expectLoaded(); }],
      ['checkout overview', async () => { await app.checkoutInfo.submitInformation(CHECKOUT.firstName, CHECKOUT.lastName, CHECKOUT.postalCode); await app.checkoutOverview.expectLoaded(); }],
      ['order complete', async () => { await app.checkoutOverview.finish(); await app.checkoutComplete.expectOrderComplete(); }],
    ];
    const slow: string[] = [];
    for (const [name, step] of steps) {
      const started = Date.now();
      await step();
      const elapsed = Date.now() - started;
      if (elapsed >= PERF_LIMITS.navigation) slow.push(`${name}: ${elapsed} ms`);
    }
    expect(slow, `ধীর step: ${slow.join(', ')}`).toEqual([]);
  });

  // TC-14.4 — Boundary: performance_glitch_user ধীর, তবে সহনীয় সর্বোচ্চ সীমার মধ্যে
  test('TC-14.4 | Boundary: performance_glitch_user signs in within the 10 second ceiling', async () => {
    const elapsed = await timedLogin(USERS.glitch.username);
    console.log(`performance_glitch_user login time: ${elapsed} ms`);
    expect(elapsed).toBeLessThan(PERF_LIMITS.glitchLoginMax);
  });

  // TC-14.5 — Positive: performance_glitch_user পুরো order শেষ করতে পারে
  test('TC-14.5 | Positive: performance_glitch_user can complete an order end to end', async () => {
    await timedLogin(USERS.glitch.username);
    await app.goToOverviewWith([PRODUCTS.backpack.name]);
    await app.checkoutOverview.finish();
    await app.checkoutComplete.expectOrderComplete();
  });

  // TC-14.6 — Defect check: glitch user-এরও সাধারণ user-এর মতো ৩ সেকেন্ডে login হওয়া উচিত
  test.fail('TC-14.6 | Defect check: performance_glitch_user should sign in as fast as standard_user', async () => {
    const elapsed = await timedLogin(USERS.glitch.username);
    expect(elapsed, `login লেগেছে ${elapsed} ms, সীমা ${PERF_LIMITS.login} ms`).toBeLessThan(PERF_LIMITS.login);
  });
});
