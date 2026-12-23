import { test, expect } from '@playwright/test';
import { App, USERS, PRODUCTS, CHECKOUT, TOTAL_PRODUCTS } from '../src';

/**
 * TC-12 | visual_user — defect hunting suite
 * Login page-এ ঘোষিত ৬টি account-এর শেষটি। এতে visual / UI mismatch রাখা আছে।
 * Functional flow ঠিক থাকলেও যা *দেখানো* হয় তা ভুল হতে পারে —
 * তাই image আর price-এর মতো displayed data ধরে ধরে যাচাই করা হয়েছে।
 */
test.describe('TC-12 | visual_user defect checks', () => {
  // test.fail() = জানা defect, এখনো আছে বলে test fail করাই প্রত্যাশিত (CI সবুজ থাকে)।
  // Defect fix হলে test pass করবে, Playwright সেটাকে "expected to fail, but passed" বলে
  // লাল করবে — তখন test.fail() সরিয়ে সাধারণ test() করে দিতে হবে।
  let app: App;

  test.beforeEach(async ({ page }) => {
    app = new App(page);
    await app.loginAs(USERS.visual.username, USERS.visual.password);
    await app.inventory.expectLoaded();
  });

  // afterEach — cart reset করে logout, যাতে পরের test পরিষ্কার state পায়।
  test.afterEach(async () => {
    await app.inventory.safeCleanup();
  });

  // TC-12.1 — visual_user login করে ছয়টি product দেখতে পায়
  test('TC-12.1 | Positive: visual_user signs in and sees six products', async () => {
    await expect(app.inventory.items).toHaveCount(TOTAL_PRODUCTS);
  });

  // TC-12.2 — product-এর নাম ঠিক আছে
  test('TC-12.2 | Positive: the product names are correct for visual_user', async () => {
    const names = await app.inventory.productNames();
    for (const product of Object.values(PRODUCTS)) expect(names).toContain(product.name);
  });

  // TC-12.3 — প্রতিটি product-এর price catalog-এর সাথে মেলা উচিত
  test.fail('TC-12.3 | Defect check: every price should match the catalog', async () => {
    const wrong: string[] = [];
    for (const product of Object.values(PRODUCTS)) {
      const shown = (await app.inventory.itemCard(product.name).locator('.inventory_item_price').innerText()).trim();
      if (shown !== `$${product.price}`) wrong.push(`${product.name}: expected $${product.price}, shown ${shown}`);
    }
    // ভুল দাম দেখানো মানে customer ভুল দামে কিনছে — তাই এটি functional ঝুঁকিও
    expect(wrong, `ভুল price: ${wrong.join(' | ')}`).toEqual([]);
  });

  // TC-12.4 — কোনো product-এর image 404 placeholder হওয়া উচিত নয়
  test.fail('TC-12.4 | Defect check: no product should fall back to the 404 image', async () => {
    const broken = await app.inventory.items.evaluateAll((cards) =>
      cards
        .map((c) => ({
          name: c.querySelector('.inventory_item_name')?.textContent?.trim() ?? '',
          src: c.querySelector('img')?.getAttribute('src') ?? '',
        }))
        .filter((x) => /sl-404/.test(x.src))
        .map((x) => `${x.name} -> ${x.src}`),
    );
    expect(broken, `404 placeholder দেখাচ্ছে: ${broken.join(' | ')}`).toEqual([]);
  });

  // TC-12.5 — ছয়টি image আলাদা হওয়া উচিত
  test('TC-12.5 | Defect check: every product image should be distinct', async () => {
    const sources = await app.inventory.itemImages.evaluateAll((imgs) =>
      imgs.map((img) => (img as HTMLImageElement).getAttribute('src')),
    );
    expect(new Set(sources).size).toBe(TOTAL_PRODUCTS);
  });

  // TC-12.6 — sorting visual_user-এর জন্যও কাজ করে
  test('TC-12.6 | Positive: sorting Z to A works for visual_user', async () => {
    await app.inventory.sortBy('za');
    const names = await app.inventory.productNames();
    expect(names).toEqual([...names].sort((a, b) => b.localeCompare(a)));
  });

  // TC-12.7 — add আর remove দুটোই কাজ করে
  test('TC-12.7 | Positive: add and remove both work for visual_user', async () => {
    await app.inventory.addItemToCart(PRODUCTS.backpack.name);
    await expect(app.inventory.cartBadge).toHaveText('1');
    await app.inventory.removeItemFromCart(PRODUCTS.backpack.name);
    await expect(app.inventory.cartBadge).toHaveCount(0);
  });

  // TC-12.8 — visual_user পুরো order শেষ করতে পারে
  test('TC-12.8 | Positive: visual_user can complete an order end to end', async () => {
    await app.inventory.addItemToCart(PRODUCTS.bikeLight.name);
    await app.inventory.openCart();
    await app.cart.checkout();
    await app.checkoutInfo.submitInformation(CHECKOUT.firstName, CHECKOUT.lastName, CHECKOUT.postalCode);
    await app.checkoutOverview.expectLoaded();
    await app.checkoutOverview.finish();
    await app.checkoutComplete.expectOrderComplete();
  });

  // TC-12.9 — cart page-এর দাম inventory page-এর দামের সাথে মিলতে হবে
  test.fail('TC-12.9 | Defect check: the cart price should match the catalog price', async () => {
    const shownOnInventory = (await app.inventory.itemCard(PRODUCTS.backpack.name)
      .locator('.inventory_item_price').innerText()).trim();
    await app.inventory.addItemToCart(PRODUCTS.backpack.name);
    await app.inventory.openCart();
    await app.cart.expectItemCount(1);
    const shownInCart = (await app.cart.cartItems.first().locator('.inventory_item_price').innerText()).trim();
    // দুই screen-এ একই দাম, আর সেটি catalog-এর দামই হওয়া উচিত
    expect(shownInCart).toBe(shownOnInventory);
    expect(shownInCart, 'catalog price থেকে আলাদা').toBe(`$${PRODUCTS.backpack.price}`);
  });
  // TC-12.10 — sidebar-এর All Items দিয়ে ফিরলে দাম বদলানো উচিত নয়
  test('TC-12.10 | Defect check: prices should not change when navigating with All Items', async () => {
    const before = await app.inventory.productPrices();
    await app.inventory.openMenu();
    await app.inventory.allItemsLink.click();
    await app.inventory.expectLoaded();
    const after = await app.inventory.productPrices();
    // প্রতিবার নতুন দাম মানে কোনো দামই বিশ্বাসযোগ্য নয়
    expect(after, `আগে ${before.join(', ')} | পরে ${after.join(', ')}`).toEqual(before);
  });

  // TC-12.11 — reload করলেও দাম একই থাকা উচিত
  test.fail('TC-12.11 | Defect check: prices should survive a page reload', async ({ page }) => {
    const before = await app.inventory.productPrices();
    await page.reload();
    await app.inventory.expectLoaded();
    expect(await app.inventory.productPrices()).toEqual(before);
  });

  // TC-12.12 — দাম দুই দশমিক সহ হওয়া উচিত
  test.fail('TC-12.12 | Defect check: every price should be formatted with two decimals', async ({ page }) => {
    // দাম যেহেতু প্রতিবার random (প্রায় ১৩% দাম ভাঙা আসে), একবার দেখে বলা যায় না —
    // তাই সর্বোচ্চ ১৫ বার load করে (৯০টি দাম) দেখা হয়, প্রথম ভাঙা দাম পেলেই থামে।
    // ৫ load-এ না-ধরার সম্ভাবনা ছিল ~১.৫%; ১৫ load-এ তা কার্যত শূন্য, তাই test.fail() নির্ভরযোগ্য।
    const malformed: string[] = [];
    for (let load = 0; load < 15 && malformed.length === 0; load++) {
      if (load > 0) {
        await page.reload();
        await app.inventory.expectLoaded();
      }
      const prices = (await app.inventory.itemPrices.allTextContents()).map((p) => p.trim());
      malformed.push(...prices.filter((p) => !/^\$\d+\.\d{2}$/.test(p)));
    }
    // "$23.2" এর মতো এক দশমিকের দাম দেখতে ভাঙা লাগে আর ভুল বোঝায়
    expect(malformed, `format ভাঙা: ${[...new Set(malformed)].join(', ')}`).toEqual([]);
  });

  // TC-12.13 — cart icon header-এর ডান পাশে, sort dropdown-এর উপর নয়
  test.fail('TC-12.13 | Defect check: the cart icon should not overlap the sort dropdown', async ({ page }) => {
    const cart = await app.inventory.cartLink.boundingBox();
    const header = await page.locator('#header_container').boundingBox();
    expect(cart).not.toBeNull();
    // standard_user-এ icon টি ডান প্রান্তে থাকে, এখানে সরে গেছে কিনা দেখা হচ্ছে
    expect(cart!.x, 'cart icon বাঁ দিকে সরে গেছে').toBeGreaterThan(header!.width / 2);
    expect(
      await app.inventory.elementsOverlap(app.inventory.cartLink, app.inventory.sortDropdown),
      'cart icon sort dropdown-এর উপর পড়েছে',
    ).toBe(false);
  });

  // TC-12.14 — যে দাম দেখানো হয়েছে, bill-ও সেই দামেই হওয়া উচিত
  test.fail('TC-12.14 | Defect check: the checkout should charge the price that was shown', async () => {
    const shown = (
      await app.inventory.itemCard(PRODUCTS.backpack.name).locator('.inventory_item_price').innerText()
    ).trim();
    await app.goToOverviewWith([PRODUCTS.backpack.name]);
    const charged = `$${(await app.checkoutOverview.subtotal()).toFixed(2)}`;
    expect(charged, `দেখানো হয়েছে ${shown}, bill হয়েছে ${charged}`).toBe(shown);
  });
});
