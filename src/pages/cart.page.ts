import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './base.page';

/**
 * CartPage — /cart.html। Cart-এর item list, quantity,
 * Continue Shopping আর Checkout button এখানে handle হয়।
 */
export class CartPage extends BasePage {
  readonly cartItems: Locator;
  readonly cartItemNames: Locator;
  readonly cartQuantities: Locator;
  readonly checkoutButton: Locator;
  readonly continueShoppingButton: Locator;
  readonly qtyLabel: Locator;
  readonly descLabel: Locator;

  constructor(page: Page) {
    super(page);

    this.cartItems = page.locator('.cart_item');
    this.cartItemNames = page.locator('.cart_item .inventory_item_name');
    this.cartQuantities = page.locator('.cart_quantity');
    this.checkoutButton = page.locator('#checkout');
    this.continueShoppingButton = page.locator('#continue-shopping');
    this.qtyLabel = page.locator('.cart_quantity_label');
    this.descLabel = page.locator('.cart_desc_label');
  }

  /** Cart page-এ আসার পর URL + title verify করে। */
  async expectLoaded(): Promise<void> {
    await expect(this.page).toHaveURL(/cart\.html/);
    await expect(this.pageTitle).toHaveText('Your Cart');
  }

  /** Cart-এ কয়টা item আছে — count assertion. */
  async expectItemCount(count: number): Promise<void> {
    await expect(this.cartItems).toHaveCount(count);
  }

  /** নির্দিষ্ট product cart-এ আছে কিনা। */
  async expectItemPresent(productName: string): Promise<void> {
    await expect(this.cartItems.filter({ hasText: productName })).toHaveCount(1);
  }

  /** নির্দিষ্ট product cart-এ নেই — remove-এর পর এটা check করা হয়। */
  async expectItemAbsent(productName: string): Promise<void> {
    await expect(this.cartItems.filter({ hasText: productName })).toHaveCount(0);
  }

  /** Cart-এর item name গুলো list করে। */
  async itemNames(): Promise<string[]> {
    return (await this.cartItemNames.allTextContents()).map((t) => t.trim());
  }

  /** Cart page থেকে item remove করে। */
  async removeItem(productName: string): Promise<void> {
    await this.cartItems.filter({ hasText: productName }).getByRole('button', { name: 'Remove' }).click();
  }

  /** Continue Shopping — inventory page-এ ফিরে যায়। */
  async continueShopping(): Promise<void> {
    await this.continueShoppingButton.click();
  }

  /** Checkout — step one (information) page-এ যায়। */
  async checkout(): Promise<void> {
    await this.checkoutButton.click();
  }

  /** Cart-এর সব item-এর price total করে — overview page-এর maths verify করতে লাগে। */
  async itemsSubtotal(): Promise<number> {
    const prices = await this.page.locator('.cart_item .inventory_item_price').allTextContents();
    return prices.reduce((sum, p) => sum + Number(p.replace('$', '').trim()), 0);
  }
}
