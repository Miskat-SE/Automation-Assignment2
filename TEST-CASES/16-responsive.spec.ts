import { test, expect, type Page } from '@playwright/test';
import { App, PRODUCTS, TOTAL_PRODUCTS, VIEWPORTS } from '../src';

/**
 * TC-16 | Responsive layout (non-functional)
 * Phone আর desktop width-এ layout ঠিক থাকে আর মূল flow কাজ করে কিনা।
 * Viewport এখানে test.use দিয়ে ঠিক করা — headed full-screen rule এখানে viewport বদলায় না।
 */

/** Page-এ horizontal scroll আছে কিনা — থাকলে content screen-এর বাইরে চলে গেছে. */
async function hasHorizontalScroll(page: Page): Promise<boolean> {
  return page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
}

/** Product card গুলো কয়টি column-এ সাজানো. */
async function productColumns(page: Page): Promise<number> {
  return page.evaluate(
    () => new Set([...document.querySelectorAll('.inventory_item')].map((e) => Math.round(e.getBoundingClientRect().left))).size,
  );
}

test.describe('TC-16 | Responsive layout', () => {
  let app: App;

  test.beforeEach(async ({ page }) => {
    app = new App(page);
  });

  test.afterEach(async () => {
    await app.inventory.safeCleanup();
  });

  test.describe('mobile (375 px)', () => {
    test.use({ viewport: VIEWPORTS.mobile });

    // TC-16.1 — Positive: phone-এ product গুলো এক column-এ, কোনো horizontal scroll নেই
    test('TC-16.1 | Positive: products stack in one column with no horizontal scroll', async ({ page }) => {
      await app.loginAsStandardUser();
      await expect(app.inventory.items).toHaveCount(TOTAL_PRODUCTS);
      expect(await productColumns(page)).toBe(1);
      expect(await hasHorizontalScroll(page)).toBe(false);
    });

    // TC-16.2 — Positive: phone-এ menu আর cart icon হাতের নাগালে থাকে
    test('TC-16.2 | Positive: the menu and the cart icon stay usable', async () => {
      await app.loginAsStandardUser();
      await expect(app.inventory.cartLink).toBeInViewport();
      await app.inventory.openMenu();
      await expect(app.inventory.logoutLink).toBeVisible();
      await app.inventory.closeMenu();
    });

    // TC-16.3 — Positive: phone-এ পুরো order শেষ করা যায়
    test('TC-16.3 | Positive: an order can be completed end to end', async () => {
      await app.loginAsStandardUser();
      await app.goToOverviewWith([PRODUCTS.backpack.name]);
      await app.checkoutOverview.finish();
      await app.checkoutComplete.expectOrderComplete();
    });
  });

  test.describe('smallest phone (320 px)', () => {
    test.use({ viewport: VIEWPORTS.smallestPhone });

    // TC-16.4 — Boundary (min): ৩২০ px-এও login, products আর cart page screen-এর বাইরে যায় না
    test('TC-16.4 | Boundary (min): login, products and cart fit a 320 px screen', async ({ page }) => {
      const overflow: string[] = [];
      await app.login.goto();
      if (await hasHorizontalScroll(page)) overflow.push('login');
      await app.login.login('standard_user', 'secret_sauce');
      await app.inventory.expectLoaded();
      if (await hasHorizontalScroll(page)) overflow.push('products');
      await app.inventory.openCart();
      if (await hasHorizontalScroll(page)) overflow.push('cart');
      expect(overflow, `horizontal scroll আছে: ${overflow.join(', ')}`).toEqual([]);
    });
  });

  test.describe('desktop (1280 px)', () => {
    test.use({ viewport: VIEWPORTS.desktop });

    // TC-16.5 — Positive: desktop-এ layout চওড়া হয় — একাধিক column
    test('TC-16.5 | Positive: products use more than one column on desktop', async ({ page }) => {
      await app.loginAsStandardUser();
      expect(await productColumns(page)).toBeGreaterThan(1);
    });
  });
});
