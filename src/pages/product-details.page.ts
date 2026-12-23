import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './base.page';

/**
 * ProductDetailsPage — একটি product-এর detail screen (/inventory-item.html?id=N)।
 * এখান থেকেও cart-এ add/remove করা যায়, তাই আলাদা page object দরকার।
 */
export class ProductDetailsPage extends BasePage {
  readonly name: Locator;
  readonly description: Locator;
  readonly price: Locator;
  readonly image: Locator;
  readonly addToCartButton: Locator;
  readonly removeButton: Locator;
  readonly backButton: Locator;

  constructor(page: Page) {
    super(page);

    this.name = page.locator('.inventory_details_name');
    this.description = page.locator('.inventory_details_desc');
    this.price = page.locator('.inventory_details_price');
    this.image = page.locator('.inventory_details_img');
    // Details page-এ button-এর id fixed — getByRole-এর চেয়ে এটা নির্ভরযোগ্য
    this.addToCartButton = page.locator('#add-to-cart');
    this.removeButton = page.locator('#remove');
    this.backButton = page.locator('#back-to-products');
  }

  /** Details page load হয়েছে কিনা — URL check. */
  async expectLoaded(): Promise<void> {
    await expect(this.page).toHaveURL(/inventory-item\.html/);
    await expect(this.name).toBeVisible();
  }

  /** Expected product-টাই খুলেছে কিনা verify করে। */
  async expectProduct(productName: string, expectedPrice: string): Promise<void> {
    await expect(this.name).toHaveText(productName);
    await expect(this.price).toHaveText(expectedPrice);
    await expect(this.description).not.toBeEmpty();
    await expect(this.image).toBeVisible();
  }

  async addToCart(): Promise<void> {
    await this.addToCartButton.click();
  }

  async removeFromCart(): Promise<void> {
    await this.removeButton.click();
  }

  /**
   * ভুল বা অনুপস্থিত id দিলে SauceDemo "ITEM NOT FOUND" placeholder দেখায়।
   * Page crash করে না — এটাই negative case-এর expected behaviour.
   */
  async expectItemNotFound(): Promise<void> {
    await expect(this.name).toHaveText('ITEM NOT FOUND');
    await expect(this.backButton).toBeVisible();
  }

  /** Back to products — inventory page-এ ফিরে যায়। */
  async backToProducts(): Promise<void> {
    await this.backButton.click();
  }
}
