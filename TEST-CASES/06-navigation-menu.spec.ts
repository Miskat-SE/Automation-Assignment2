import { test, expect } from '@playwright/test';
import { App, PRODUCTS, MENU_ITEMS, DYNAMIC_CATALOG_ITEMS, DYNAMIC_CATALOG_PAGES, TOTAL_PRODUCTS, ALL_PRODUCT_NAMES } from '../src';

/**
 * TC-06 | Burger menu / navigation module
 * All Items, About, Logout, Reset App State — চারটি menu item
 * আর menu open/close behavior এখানে যাচাই করা হয়।
 */
test.describe('TC-06 | Navigation Menu', () => {
  // test.fail() = জানা defect, এখনো আছে বলে test fail করাই প্রত্যাশিত (CI সবুজ থাকে)।
  // Defect fix হলে test pass করবে, Playwright সেটাকে "expected to fail, but passed" বলে
  // লাল করবে — তখন test.fail() সরিয়ে সাধারণ test() করে দিতে হবে।
  let app: App;

  test.beforeEach(async ({ page }) => {
    app = new App(page);
    await app.loginAsStandardUser();
  });

  // afterEach — cart reset করে logout, যাতে পরের test পরিষ্কার state পায়।
  test.afterEach(async () => {
    await app.inventory.safeCleanup();
  });

  // TC-06.1 — Positive: menu খুললে পাঁচটি option দেখা যায়
  test('TC-06.1 | Positive: the menu offers five options', async () => {
    await app.inventory.openMenu();
    // Dynamic Catalog নতুন যোগ হয়েছে, তাই এখন মোট পাঁচটি option
    const items = (await app.inventory.page.locator('.bm-item-list > a.menu-item').allTextContents())
      .map((t) => t.replace(/\s+/g, ' ').trim());
    expect(items).toEqual([...MENU_ITEMS]);
  });

  // TC-06.2 — Positive: cross button-এ click করলে menu বন্ধ হয়
  test('TC-06.2 | Positive: the cross button closes the menu', async () => {
    await app.inventory.openMenu();
    await app.inventory.closeMenu();
    await expect(app.inventory.allItemsLink).toBeHidden();
  });

  // TC-06.3 — Positive: All Items — cart page থেকে inventory page-এ ফেরায়
  test('TC-06.3 | Positive: All Items returns from the cart to the inventory page', async () => {
    await app.inventory.openCart();
    await app.cart.expectLoaded();
    await app.cart.openMenu();
    await app.cart.allItemsLink.click();
    await app.inventory.expectLoaded();
  });

  // TC-06.4 — Positive: About link Sauce Labs site-এ point করে
  test('TC-06.4 | Positive: the About link points to the Sauce Labs site', async () => {
    await app.inventory.openMenu();
    // External site-এ navigate না করে href target যাচাই করা হয়েছে,
    // কারণ বাইরের site down থাকলে test flaky হয়ে যেত।
    await expect(app.inventory.aboutLink).toHaveAttribute('href', 'https://saucelabs.com/');
  });

  // TC-06.5 — Positive: Logout — session শেষ করে login page-এ ফেরায়
  test('TC-06.5 | Positive: Logout ends the session and returns to the login page', async ({ page }) => {
    await app.inventory.openMenu();
    await app.inventory.logoutLink.click();
    await expect(page).toHaveURL('https://www.saucedemo.com/');
    await app.login.expectFormVisible();
  });

  // TC-06.6 — Positive: Reset App State — cart badge মুছে দেয়
  test('TC-06.6 | Positive: Reset App State clears the cart badge', async () => {
    await app.inventory.addItemsToCart([PRODUCTS.backpack.name, PRODUCTS.onesie.name]);
    await expect(app.inventory.cartBadge).toHaveText('2');
    await app.inventory.openMenu();
    await app.inventory.resetAppStateLink.click();
    await expect(app.inventory.cartBadge).toHaveCount(0);
  });

  // TC-06.7 — Negative: Reset App State-এর পরেও button Remove-ই থেকে যায় (defect)
  test.fail('TC-06.7 | Negative: after Reset App State the button still reads Remove', async () => {
    await app.inventory.addItemToCart(PRODUCTS.backpack.name);
    await app.inventory.openMenu();
    await app.inventory.resetAppStateLink.click();
    await app.inventory.closeMenu();
    // Badge মুছলেও button-টি Add to cart-এ ফেরে না — এটি জানা defect
    expect(await app.inventory.buttonTextFor(PRODUCTS.backpack.name)).toBe('Add to cart');
  });

  // TC-06.9 — Positive: Dynamic Catalog submenu-তে তিনটি option আছে
  test('TC-06.9 | Positive: the Dynamic Catalog submenu offers three options', async () => {
    await app.inventory.openMenu();
    await app.inventory.openDynamicCatalog();
    const subItems = await app.inventory.dynamicCatalogSubmenu.locator('a.submenu-item').allTextContents();
    expect(subItems.map((t) => t.trim())).toEqual([...DYNAMIC_CATALOG_ITEMS]);
  });

  // TC-06.10 — Positive: Dynamic Catalog toggle করলে submenu খোলে ও বন্ধ হয়
  test('TC-06.10 | Positive: Dynamic Catalog expands and collapses on click', async () => {
    await app.inventory.openMenu();
    // প্রথম click-এ খোলে
    await app.inventory.openDynamicCatalog();
    await expect(app.inventory.dynamicCatalogLink).toHaveAttribute('aria-expanded', 'true');
    // দ্বিতীয় click-এ বন্ধ হয় — toggle behavior
    await app.inventory.dynamicCatalogLink.click();
    await expect(app.inventory.dynamicCatalogLink).toHaveAttribute('aria-expanded', 'false');
  });

  // TC-06.11 — Lazy Load catalog-এ scroll করলে নতুন card আসে
  test('TC-06.11 | Positive: the Lazy Load catalog keeps loading cards as you scroll', async () => {
    await app.inventory.openMenu();
    await app.inventory.openDynamicCatalog();
    await app.inventory.lazyLoadLink.click();
    // এটি আলাদা একটি page — inventory page-এর .inventory_item এখানে নেই
    await app.dynamicCatalog.expectLoaded(
      DYNAMIC_CATALOG_PAGES.lazyLoad.slug,
      DYNAMIC_CATALOG_PAGES.lazyLoad.title,
    );
    // প্রথম ধাপে কিছু card আসে
    await expect(app.dynamicCatalog.cards.first()).toBeVisible({ timeout: 20_000 });
    const before = await app.dynamicCatalog.cardCount();
    expect(before).toBeGreaterThan(0);
    // Scroll করলে আরও card load হওয়াই lazy loading-এর আসল প্রমাণ
    await app.dynamicCatalog.scrollToLoadMore(5);
    const after = await app.dynamicCatalog.cardCount();
    expect(after, `scroll-এর পর card বাড়েনি (before ${before}, after ${after})`).toBeGreaterThan(before);
  });

  // TC-06.12 — Spinner catalog load শেষে ছয়টি card আসে
  test('TC-06.12 | Positive: the Spinner catalog renders six cards once it has loaded', async () => {
    await app.inventory.openMenu();
    await app.inventory.openDynamicCatalog();
    await app.inventory.spinnerLink.click();
    await app.dynamicCatalog.expectLoaded(
      DYNAMIC_CATALOG_PAGES.spinner.slug,
      DYNAMIC_CATALOG_PAGES.spinner.title,
    );
    // Spinner শেষ হলে ঠিক ছয়টি product card থাকে
    await expect(app.dynamicCatalog.cards).toHaveCount(TOTAL_PRODUCTS, { timeout: 20_000 });
    await expect(app.dynamicCatalog.cardPrices).toHaveCount(TOTAL_PRODUCTS);
  });

  // TC-06.13 — Slider carousel: একবারে একটি card, ছয়টি dot
  test('TC-06.13 | Positive: the Slider catalog shows one card with six dots', async () => {
    await app.inventory.openMenu();
    await app.inventory.openDynamicCatalog();
    await app.inventory.sliderLink.click();
    await app.dynamicCatalog.expectLoaded(
      DYNAMIC_CATALOG_PAGES.slider.slug,
      DYNAMIC_CATALOG_PAGES.slider.title,
    );
    await expect(app.dynamicCatalog.sliderContainer).toBeVisible({ timeout: 20_000 });
    // Carousel, তাই একবারে একটিই card দেখা যায়
    await expect(app.dynamicCatalog.cards).toHaveCount(1);
    // ছয়টি product-এর জন্য ছয়টি dot, তার মধ্যে ঠিক একটি active
    await expect(app.dynamicCatalog.sliderDots).toHaveCount(TOTAL_PRODUCTS);
    await expect(app.dynamicCatalog.activeSliderDot).toHaveCount(1);
  });

  // TC-06.14 — Slider-এর dot-এ click করলে slide বদলায়
  test('TC-06.14 | Positive: clicking a slider dot moves to that slide', async () => {
    await app.inventory.openMenu();
    await app.inventory.openDynamicCatalog();
    await app.inventory.sliderLink.click();
    await expect(app.dynamicCatalog.sliderContainer).toBeVisible({ timeout: 20_000 });
    const firstName = await app.dynamicCatalog.currentSlideName();
    // চতুর্থ dot-এ গেলে অন্য product আসা উচিত
    await app.dynamicCatalog.goToSlide(3);
    await expect(app.dynamicCatalog.sliderDots.nth(3)).toHaveClass(/active/);
    await expect(app.dynamicCatalog.cardNames.first()).not.toHaveText(firstName);
  });

  // TC-06.8 — Positive: menu সব page থেকেই পাওয়া যায়
  test('TC-06.8 | Positive: the menu is reachable from every page', async () => {
    // Cart page
    await app.inventory.openCart();
    await expect(app.cart.menuButton).toBeVisible();
    // Checkout step one
    await app.cart.checkout();
    await expect(app.checkoutInfo.menuButton).toBeVisible();
    // Product details page
    await app.checkoutInfo.cancel();
    await app.cart.continueShopping();
    await app.inventory.openProductByName(PRODUCTS.backpack.name);
    await expect(app.details.menuButton).toBeVisible();
  });
  // TC-06.15 — slider নিজে নিজেই পরের slide-এ চলে যায়
  test('TC-06.15 | Positive: the slider auto-advances on its own', async () => {
    await app.inventory.openMenu();
    await app.inventory.openDynamicCatalog();
    await app.inventory.sliderLink.click();
    await expect(app.dynamicCatalog.sliderContainer).toBeVisible({ timeout: 20_000 });
    const first = await app.dynamicCatalog.currentSlideName();
    // কোনো click ছাড়াই card বদলে যাওয়া উচিত — carousel-এর auto-rotate
    await expect(app.dynamicCatalog.cardNames.first()).not.toHaveText(first, { timeout: 20_000 });
  });

  // TC-06.16 — dot-এর aria-label আর দেখানো product একই হতে হবে
  test('TC-06.16 | Positive: each slider dot shows the product named in its aria-label', async () => {
    await app.inventory.openMenu();
    await app.inventory.openDynamicCatalog();
    await app.inventory.sliderLink.click();
    await expect(app.dynamicCatalog.sliderContainer).toBeVisible({ timeout: 20_000 });
    // দ্বিতীয় dot-টি যে product-এর কথা বলে, click করলে সেটিই আসা উচিত
    const promised = await app.dynamicCatalog.productNameOfDot(1);
    expect(promised).not.toBe('');
    await app.dynamicCatalog.goToSlide(1);
    await expect(app.dynamicCatalog.cardNames.first()).toHaveText(promised);
  });

  // TC-06.17 — spinner catalog-এর প্রতিটি card-এ নাম আর দাম দুটোই থাকে
  test('TC-06.17 | Positive: every Spinner catalog card carries a name and a price', async () => {
    await app.inventory.openMenu();
    await app.inventory.openDynamicCatalog();
    await app.inventory.spinnerLink.click();
    await expect(app.dynamicCatalog.cards).toHaveCount(TOTAL_PRODUCTS, { timeout: 20_000 });
    const names = (await app.dynamicCatalog.cardNames.allTextContents()).map((t) => t.trim());
    const prices = (await app.dynamicCatalog.cardPrices.allTextContents()).map((t) => t.trim());
    // ছয়টি নামই catalog-এর, আর প্রতিটি দাম $ দিয়ে শুরু
    for (const name of names) expect(ALL_PRODUCT_NAMES).toContain(name);
    for (const price of prices) expect(price).toMatch(/^\$\d+\.\d{2}$/);
  });

  // TC-06.18 — lazy load-এ placeholder শেষে আসল card হয়ে যায়
  test('TC-06.18 | Positive: Lazy Load placeholders are replaced by real cards', async () => {
    await app.inventory.openMenu();
    await app.inventory.openDynamicCatalog();
    await app.inventory.lazyLoadLink.click();
    await expect(app.dynamicCatalog.cards.first()).toBeVisible({ timeout: 20_000 });
    // শুরুতে কিছু placeholder থাকে, scroll করলে আসল card-এর সংখ্যা বাড়ে
    const cardsBefore = await app.dynamicCatalog.cardCount();
    await app.dynamicCatalog.scrollToLoadMore(4);
    const namesAfter = await app.dynamicCatalog.cardNames.count();
    expect(namesAfter).toBeGreaterThan(0);
    expect(await app.dynamicCatalog.cardCount()).toBeGreaterThan(cardsBefore);
  });
  // TC-06.19 — Lazy Load catalog-এ একই product বারবার আসা উচিত নয়
  test.fail('TC-06.19 | Defect check: the Lazy Load catalog should not repeat the same product', async () => {
    await app.inventory.openMenu();
    await app.inventory.openDynamicCatalog();
    await app.inventory.lazyLoadLink.click();
    await expect(app.dynamicCatalog.cards.first()).toBeVisible({ timeout: 20_000 });
    await app.dynamicCatalog.scrollToLoadMore(8);
    const names = (await app.dynamicCatalog.cardNames.allTextContents()).map((n) => n.trim());
    const unique = new Set(names);
    // প্রতিটি card আলাদা product হওয়ার কথা — card সংখ্যা আর unique নামের সংখ্যা সমান হবে
    const duplicates = names.length - unique.size;
    expect(duplicates, `${names.length}টি card-এ মাত্র ${unique.size}টি আলাদা product — ${duplicates}টি পুনরাবৃত্তি`).toBe(0);
  });

  // TC-06.20 — scroll করতে করতে catalog-এর শেষ পাওয়া উচিত
  test.fail('TC-06.20 | Defect check: the Lazy Load catalog should reach an end', async () => {
    test.setTimeout(120_000);
    await app.inventory.openMenu();
    await app.inventory.openDynamicCatalog();
    await app.inventory.lazyLoadLink.click();
    await expect(app.dynamicCatalog.cards.first()).toBeVisible({ timeout: 20_000 });
    // যতবারই scroll করি, এক সময় card-এর সংখ্যা থেমে যাওয়া উচিত
    let previous = -1;
    let stoppedAt = -1;
    for (let round = 1; round <= 15; round++) {
      await app.dynamicCatalog.scrollToLoadMore(2);
      const current = await app.dynamicCatalog.cardCount();
      if (current === previous) { stoppedAt = round; break; }
      previous = current;
    }
    expect(stoppedAt, `১৫ দফা scroll-এর পরেও নতুন card আসছেই — card এখন ${previous}টি, শেষ নেই`)
      .toBeGreaterThan(0);
  });
});
