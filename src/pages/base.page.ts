import { Page, Locator, expect } from '@playwright/test';

/**
 * BasePage — সব page-এর common element গুলো এখানে রাখা হয়েছে।
 * Header (cart badge, burger menu) আর Footer সব page-এ থাকে,
 * তাই inheritance ব্যবহার করে duplicate code avoid করা হয়েছে।
 */
export class BasePage {
  readonly page: Page;

  // ---------- Header elements ----------
  readonly appLogo: Locator;
  readonly cartLink: Locator;
  readonly cartBadge: Locator;
  readonly pageTitle: Locator;

  // ---------- Burger menu (sidebar) elements ----------
  readonly menuButton: Locator;
  readonly menuCloseButton: Locator;
  readonly allItemsLink: Locator;
  readonly dynamicCatalogLink: Locator;
  readonly dynamicCatalogSubmenu: Locator;
  readonly lazyLoadLink: Locator;
  readonly spinnerLink: Locator;
  readonly sliderLink: Locator;
  readonly aboutLink: Locator;
  readonly logoutLink: Locator;
  readonly resetAppStateLink: Locator;

  // ---------- Footer elements ----------
  readonly xLink: Locator;
  readonly facebookLink: Locator;
  readonly linkedinLink: Locator;
  readonly footerCopy: Locator;

  constructor(page: Page) {
    this.page = page;

    this.appLogo = page.locator('.app_logo');
    this.cartLink = page.locator('.shopping_cart_link');
    this.cartBadge = page.locator('.shopping_cart_badge');
    this.pageTitle = page.locator('.title');

    this.menuButton = page.locator('#react-burger-menu-btn');
    this.menuCloseButton = page.locator('#react-burger-cross-btn');
    this.allItemsLink = page.locator('#inventory_sidebar_link');
    this.dynamicCatalogLink = page.locator('#dynamic_catalog_sidebar_link');
    this.dynamicCatalogSubmenu = page.locator('#dynamic_catalog_submenu');
    this.lazyLoadLink = page.locator('#dynamic_catalog_lazy_load_link');
    this.spinnerLink = page.locator('#dynamic_catalog_spinner_link');
    this.sliderLink = page.locator('#dynamic_catalog_slider_link');
    this.aboutLink = page.locator('#about_sidebar_link');
    this.logoutLink = page.locator('#logout_sidebar_link');
    this.resetAppStateLink = page.locator('#reset_sidebar_link');

    // Twitter এখন X — তাই class social_x
    this.xLink = page.locator('.social_x a');
    this.facebookLink = page.locator('.social_facebook a');
    this.linkedinLink = page.locator('.social_linkedin a');
    this.footerCopy = page.locator('.footer_copy');
  }

  /** Burger menu open করে sidebar visible হয়েছে কিনা confirm করে। */
  async openMenu(): Promise<void> {
    await this.menuButton.click();
    // Sidebar-এ animation আছে, তাই visibility-র জন্য wait করা হয়েছে
    await expect(this.allItemsLink).toBeVisible();
  }

  /** Sidebar close করে — cross button-এ click. */
  async closeMenu(): Promise<void> {
    await this.menuCloseButton.click();
    await expect(this.allItemsLink).toBeHidden();
  }

  /** Menu থেকে logout — login page-এ ফিরে আসবে। */
  async logout(): Promise<void> {
    await this.openMenu();
    await this.logoutLink.click();
  }

  /** Reset App State — cart খালি করে আর সব button reset করে। */
  async resetAppState(): Promise<void> {
    await this.openMenu();
    await this.resetAppStateLink.click();
    await this.closeMenu();
  }

  /** Cart badge-এর number return করে। Badge না থাকলে 0 — এটাই min boundary. */
  async cartCount(): Promise<number> {
    if ((await this.cartBadge.count()) === 0) return 0;
    return Number((await this.cartBadge.textContent())?.trim());
  }

  /** Cart icon-এ click করে cart page-এ যায়। */
  async openCart(): Promise<void> {
    await this.cartLink.click();
  }

  /** Dynamic Catalog submenu খোলে — chevron-এ click করলে expand হয়। */
  async openDynamicCatalog(): Promise<void> {
    await this.dynamicCatalogLink.click();
    await expect(this.dynamicCatalogSubmenu).toBeVisible();
  }

  /**
   * afterEach-এর জন্য best-effort cleanup.
   * Menu আগে থেকে খোলা থাকলে আবার click করলে বন্ধ হয়ে যেত,
   * তাই আগে visibility দেখে নেওয়া হয়। প্রতিটি step-এ ছোট timeout
   * দেওয়া আছে যাতে cleanup-এ আটকে test timeout না হয়।
   */
  async safeCleanup(): Promise<void> {
    // Login page-এ থাকলে cleanup-এর কিছু নেই
    if (!/\/(inventory|cart|checkout|inventory-item)/.test(new URL(this.page.url()).pathname)) {
      return;
    }
    try {
      if (!(await this.allItemsLink.isVisible())) {
        await this.menuButton.click({ timeout: 5_000 });
      }
      await this.resetAppStateLink.click({ timeout: 5_000 });
      await this.logoutLink.click({ timeout: 5_000 });
    } catch {
      // Cleanup best-effort — এখানে fail করলে test result-এ প্রভাব ফেলা উচিত নয়
    }
    // শেষ ভরসা — localStorage মুছে session একেবারে পরিষ্কার করা হয়
    await this.page.evaluate(() => window.localStorage.clear()).catch(() => undefined);
  }

  /**
   * দুটি element পর্দায় একটির উপর আরেকটি পড়ে যাচ্ছে কিনা তা বলে।
   * Visual defect ধরার জন্য bounding box-এর overlap মাপা হয় —
   * screenshot comparison ছাড়াই layout সমস্যা ধরা পড়ে।
   */
  async elementsOverlap(a: Locator, b: Locator): Promise<boolean> {
    const boxA = await a.boundingBox();
    const boxB = await b.boundingBox();
    if (!boxA || !boxB) return false;
    const overlapX = Math.min(boxA.x + boxA.width, boxB.x + boxB.width) - Math.max(boxA.x, boxB.x);
    const overlapY = Math.min(boxA.y + boxA.height, boxB.y + boxB.height) - Math.max(boxA.y, boxB.y);
    return overlapX > 0 && overlapY > 0;
  }

  /** Header আর footer — common element গুলো আছে কিনা check করে। */
  async expectCommonChromeVisible(): Promise<void> {
    await expect(this.appLogo).toHaveText('Swag Labs');
    await expect(this.cartLink).toBeVisible();
    await expect(this.menuButton).toBeVisible();
    await expect(this.footerCopy).toContainText('Sauce Labs');
  }
}
