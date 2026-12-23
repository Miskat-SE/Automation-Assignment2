import { Page, Locator, expect } from '@playwright/test';

/**
 * LoginPage — https://www.saucedemo.com/ -এর login screen.
 * Positive, negative আর boundary — তিন ধরনের test-ই এই page object ব্যবহার করে।
 */
export class LoginPage {
  readonly page: Page;

  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;
  readonly errorMessage: Locator;
  readonly errorCloseButton: Locator;
  readonly loginLogo: Locator;
  readonly credentialsPanel: Locator;

  constructor(page: Page) {
    this.page = page;

    this.usernameInput = page.locator('#user-name');
    this.passwordInput = page.locator('#password');
    this.loginButton = page.locator('#login-button');
    this.errorMessage = page.locator('[data-test="error"]');
    this.errorCloseButton = page.locator('.error-button');
    this.loginLogo = page.locator('.login_logo');
    this.credentialsPanel = page.locator('#login_credentials');
  }

  /** Login page open করে — baseURL playwright.config.ts-এ set করা আছে। */
  async goto(): Promise<void> {
    await this.page.goto('/');
    await expect(this.loginButton).toBeVisible();
  }

  /** Username + password দিয়ে login — খালি string-ও পাঠানো যায় (negative test)। */
  async login(username: string, password: string): Promise<void> {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
  }

  /** Error message-টি expected text contain করে কিনা verify করে। */
  async expectErrorMessage(text: string | RegExp): Promise<void> {
    await expect(this.errorMessage).toBeVisible();
    await expect(this.errorMessage).toContainText(text);
  }

  /** Error না থাকা মানে login successful — এই negative check-টাও দরকার। */
  async expectNoError(): Promise<void> {
    await expect(this.errorMessage).toHaveCount(0);
  }

  /** Error banner-এর X button-এ click করে banner dismiss করে। */
  async dismissError(): Promise<void> {
    await this.errorCloseButton.click();
  }

  /** Login form-এর সব element আছে কিনা — smoke level check. */
  async expectFormVisible(): Promise<void> {
    await expect(this.loginLogo).toHaveText('Swag Labs');
    await expect(this.usernameInput).toBeVisible();
    await expect(this.passwordInput).toBeVisible();
    await expect(this.loginButton).toBeVisible();
  }
}
