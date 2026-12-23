import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './base.page';

/**
 * CheckoutCompletePage — order শেষ হওয়ার page (/checkout-complete.html)।
 * Thank-you message আর Back Home button এখানে verify হয়।
 */
export class CheckoutCompletePage extends BasePage {
  readonly completeHeader: Locator;
  readonly completeText: Locator;
  readonly ponyExpressImage: Locator;
  readonly backHomeButton: Locator;
  readonly generatePdfButton: Locator;

  constructor(page: Page) {
    super(page);

    this.completeHeader = page.locator('.complete-header');
    this.completeText = page.locator('.complete-text');
    this.ponyExpressImage = page.locator('.pony_express');
    this.backHomeButton = page.locator('#back-to-products');
    // Order শেষে receipt নামানোর button — complete page-এর দ্বিতীয় action
    this.generatePdfButton = page.locator('#generate-pdf-order');
  }

  /** Order successful হয়েছে কিনা — full confirmation check. */
  async expectOrderComplete(): Promise<void> {
    await expect(this.page).toHaveURL(/checkout-complete\.html/);
    await expect(this.pageTitle).toHaveText('Checkout: Complete!');
    await expect(this.completeHeader).toContainText('Thank you for your order');
    await expect(this.completeText).toContainText('Your order has been dispatched');
    await expect(this.ponyExpressImage).toBeVisible();
  }

  /**
   * "Generate PDF order" চেপে receipt download করে এবং file-এর
   * content buffer হিসেবে ফেরত দেয়। Download event-এর জন্য wait করতে হয়,
   * কারণ file লেখা শেষ হওয়ার আগেই assertion চালালে ফাঁকা buffer পাওয়া যেত।
   */
  async downloadOrderPdf(): Promise<{ filename: string; buffer: Buffer }> {
    const [download] = await Promise.all([
      this.page.waitForEvent('download'),
      this.generatePdfButton.click(),
    ]);
    const stream = await download.createReadStream();
    const chunks: Buffer[] = [];
    for await (const chunk of stream) chunks.push(chunk as Buffer);
    return { filename: download.suggestedFilename(), buffer: Buffer.concat(chunks) };
  }

  /** Back Home — inventory page-এ ফিরে যায়, আর cart খালি হয়ে যায়। */
  async backHome(): Promise<void> {
    await this.backHomeButton.click();
  }
}
