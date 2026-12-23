import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './base.page';

/**
 * CheckoutInformationPage — checkout step one (/checkout-step-one.html)।
 * First name, last name আর postal code — এই তিনটি field-এর
 * positive, negative আর boundary test এখানে হয়।
 */
export class CheckoutInformationPage extends BasePage {
  readonly firstNameInput: Locator;
  readonly lastNameInput: Locator;
  readonly postalCodeInput: Locator;
  readonly continueButton: Locator;
  readonly cancelButton: Locator;
  readonly errorMessage: Locator;

  constructor(page: Page) {
    super(page);

    this.firstNameInput = page.locator('#first-name');
    this.lastNameInput = page.locator('#last-name');
    this.postalCodeInput = page.locator('#postal-code');
    this.continueButton = page.locator('#continue');
    this.cancelButton = page.locator('#cancel');
    this.errorMessage = page.locator('[data-test="error"]');
  }

  async expectLoaded(): Promise<void> {
    await expect(this.page).toHaveURL(/checkout-step-one\.html/);
    await expect(this.pageTitle).toHaveText('Checkout: Your Information');
  }

  /** তিনটি field fill করে, কিন্তু Continue press করে না। */
  async fillInformation(firstName: string, lastName: string, postalCode: string): Promise<void> {
    await this.firstNameInput.fill(firstName);
    await this.lastNameInput.fill(lastName);
    await this.postalCodeInput.fill(postalCode);
  }

  /** Fill করে Continue press করে — happy path-এর shortcut. */
  async submitInformation(firstName: string, lastName: string, postalCode: string): Promise<void> {
    await this.fillInformation(firstName, lastName, postalCode);
    await this.continueButton.click();
  }

  async continue(): Promise<void> {
    await this.continueButton.click();
  }

  /** Cancel — cart page-এ ফিরে যায়। */
  async cancel(): Promise<void> {
    await this.cancelButton.click();
  }

  async expectErrorMessage(text: string | RegExp): Promise<void> {
    await expect(this.errorMessage).toBeVisible();
    await expect(this.errorMessage).toContainText(text);
  }
}
