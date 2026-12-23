import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './base.page';

/**
 * CheckoutOverviewPage — checkout step two (/checkout-step-two.html)।
 * Item summary, payment/shipping info আর price calculation (subtotal + tax = total)
 * এখানে verify করা হয়।
 */
export class CheckoutOverviewPage extends BasePage {
  readonly cartItems: Locator;
  readonly paymentInfo: Locator;
  readonly shippingInfo: Locator;
  readonly subtotalLabel: Locator;
  readonly taxLabel: Locator;
  readonly totalLabel: Locator;
  readonly finishButton: Locator;
  readonly cancelButton: Locator;

  constructor(page: Page) {
    super(page);

    this.cartItems = page.locator('.cart_item');
    this.paymentInfo = page.locator('[data-test="payment-info-value"]');
    this.shippingInfo = page.locator('[data-test="shipping-info-value"]');
    this.subtotalLabel = page.locator('.summary_subtotal_label');
    this.taxLabel = page.locator('.summary_tax_label');
    this.totalLabel = page.locator('.summary_total_label');
    this.finishButton = page.locator('#finish');
    this.cancelButton = page.locator('#cancel');
  }

  async expectLoaded(): Promise<void> {
    await expect(this.page).toHaveURL(/checkout-step-two\.html/);
    await expect(this.pageTitle).toHaveText('Checkout: Overview');
  }

  /** Label থেকে number-টা বের করে আনে — "Item total: $29.99" => 29.99 */
  private async amountFrom(locator: Locator): Promise<number> {
    const text = (await locator.innerText()).trim();
    const match = text.match(/\$([\d.]+)/);
    if (!match) throw new Error(`Amount পাওয়া গেল না এই text-এ: "${text}"`);
    return Number(match[1]);
  }

  async subtotal(): Promise<number> {
    return this.amountFrom(this.subtotalLabel);
  }

  async tax(): Promise<number> {
    return this.amountFrom(this.taxLabel);
  }

  async total(): Promise<number> {
    return this.amountFrom(this.totalLabel);
  }

  /** Finish — order complete page-এ যায়। */
  async finish(): Promise<void> {
    await this.finishButton.click();
  }

  /** Cancel — inventory page-এ ফিরে যায় (step two থেকে)। */
  async cancel(): Promise<void> {
    await this.cancelButton.click();
  }
}
