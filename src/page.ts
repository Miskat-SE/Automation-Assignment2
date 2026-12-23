import type { Page } from '@playwright/test';
import { LoginPage } from './pages/login.page';
import { InventoryPage } from './pages/inventory.page';
import { CartPage } from './pages/cart.page';
import { CheckoutInformationPage } from './pages/checkout-information.page';
import { CheckoutOverviewPage } from './pages/checkout-overview.page';
import { CheckoutCompletePage } from './pages/checkout-complete.page';
import { ProductDetailsPage } from './pages/product-details.page';
import { DynamicCatalogPage } from './pages/dynamic-catalog.page';
import { USERS, CHECKOUT } from './data/test-data';

/**
 * page.ts — POM-এর entry point / helper layer।
 * প্রতিটি spec-এ আলাদা করে সাতটা page object new করার বদলে
 * এই একটা object থেকেই সব page পাওয়া যায়।
 */
export class App {
  readonly login: LoginPage;
  readonly inventory: InventoryPage;
  readonly details: ProductDetailsPage;
  readonly cart: CartPage;
  readonly checkoutInfo: CheckoutInformationPage;
  readonly checkoutOverview: CheckoutOverviewPage;
  readonly checkoutComplete: CheckoutCompletePage;
  readonly dynamicCatalog: DynamicCatalogPage;

  constructor(readonly page: Page) {
    this.login = new LoginPage(page);
    this.inventory = new InventoryPage(page);
    this.details = new ProductDetailsPage(page);
    this.cart = new CartPage(page);
    this.checkoutInfo = new CheckoutInformationPage(page);
    this.checkoutOverview = new CheckoutOverviewPage(page);
    this.checkoutComplete = new CheckoutCompletePage(page);
    this.dynamicCatalog = new DynamicCatalogPage(page);
  }

  /** যেকোনো URL খোলার সাধারণ helper. */
  async openPage(url: string): Promise<void> {
    await this.page.goto(url);
  }

  /** beforeEach-এ ব্যবহার হয় — login করে inventory page-এ পৌঁছে দেয়। */
  async loginAsStandardUser(): Promise<void> {
    await this.login.goto();
    await this.login.login(USERS.standard.username, USERS.standard.password);
    await this.inventory.expectLoaded();
  }

  /** যেকোনো user দিয়ে login — negative test-এ কাজে লাগে। */
  async loginAs(username: string, password: string): Promise<void> {
    await this.login.goto();
    await this.login.login(username, password);
  }

  /** Product cart-এ দিয়ে সোজা checkout overview পর্যন্ত নিয়ে যায়। */
  async goToOverviewWith(productNames: string[]): Promise<void> {
    await this.inventory.addItemsToCart(productNames);
    await this.inventory.openCart();
    await this.cart.expectLoaded();
    await this.cart.checkout();
    await this.checkoutInfo.expectLoaded();
    await this.checkoutInfo.submitInformation(CHECKOUT.firstName, CHECKOUT.lastName, CHECKOUT.postalCode);
    await this.checkoutOverview.expectLoaded();
  }
}

/** পুরোনো signature-টাও রাখা হলো, যাতে আগের script গুলো ভাঙে না। */
export async function openPage(page: Page, url: string): Promise<void> {
  await page.goto(url);
}
