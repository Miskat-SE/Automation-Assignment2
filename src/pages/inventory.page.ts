import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './base.page';

/** Sorting dropdown-এর valid value গুলো — product-এর option value. */
export type SortOption = 'az' | 'za' | 'lohi' | 'hilo';

/**
 * InventoryPage — login-এর পর product listing page (/inventory.html)।
 * Product list, sorting আর add/remove to cart — সব এখানে handle হয়।
 */
export class InventoryPage extends BasePage {
  readonly items: Locator;
  readonly itemNames: Locator;
  readonly itemPrices: Locator;
  readonly itemDescriptions: Locator;
  readonly itemImages: Locator;
  readonly sortDropdown: Locator;
  readonly activeSortLabel: Locator;

  constructor(page: Page) {
    super(page);

    this.items = page.locator('.inventory_item');
    this.itemNames = page.locator('.inventory_item_name');
    this.itemPrices = page.locator('.inventory_item_price');
    this.itemDescriptions = page.locator('.inventory_item_desc');
    this.itemImages = page.locator('.inventory_item_img img');
    this.sortDropdown = page.locator('[data-test="product-sort-container"]');
    this.activeSortLabel = page.locator('.active_option');
  }

  /** Page-টা ঠিকভাবে load হয়েছে কিনা — URL + title দুটোই check করা হয়। */
  async expectLoaded(): Promise<void> {
    await expect(this.page).toHaveURL(/inventory\.html/);
    await expect(this.pageTitle).toHaveText('Products');
  }

  /** Product name দিয়ে ওই product-এর card return করে। */
  itemCard(productName: string): Locator {
    return this.items.filter({ hasText: productName });
  }

  /** নাম দিয়ে product cart-এ add করে। */
  async addItemToCart(productName: string): Promise<void> {
    await this.itemCard(productName).getByRole('button', { name: 'Add to cart' }).click();
  }

  /** নাম দিয়ে product cart থেকে remove করে। */
  async removeItemFromCart(productName: string): Promise<void> {
    await this.itemCard(productName).getByRole('button', { name: 'Remove' }).click();
  }

  /** একবারে অনেক product add করে — max boundary test-এ কাজে লাগে। */
  async addItemsToCart(productNames: string[]): Promise<void> {
    for (const name of productNames) await this.addItemToCart(name);
  }

  /** Product-এর button-এর text (Add to cart / Remove) return করে। */
  async buttonTextFor(productName: string): Promise<string> {
    return (await this.itemCard(productName).locator('button').innerText()).trim();
  }

  /** Dropdown থেকে sorting select করে। */
  async sortBy(option: SortOption): Promise<void> {
    await this.sortDropdown.selectOption(option);
  }

  /** Screen-এ দেখানো product name গুলো order অনুযায়ী return করে। */
  async productNames(): Promise<string[]> {
    return (await this.itemNames.allTextContents()).map((t) => t.trim());
  }

  /** Price গুলো number হিসেবে return করে ($ sign বাদ দিয়ে)। */
  async productPrices(): Promise<number[]> {
    const raw = await this.itemPrices.allTextContents();
    return raw.map((p) => Number(p.replace('$', '').trim()));
  }

  /** Product name-এ click করে details page-এ যায়। */
  async openProductByName(productName: string): Promise<void> {
    await this.itemNames.filter({ hasText: productName }).click();
  }

  /** Product image-এ click করে details page-এ যায় (আলাদা entry point)। */
  async openProductByImage(productName: string): Promise<void> {
    await this.itemCard(productName).locator('.inventory_item_img a').click();
  }
}
