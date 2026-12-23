import { test, expect } from '@playwright/test';
import { App, SOCIAL_LINKS } from '../src';

/**
 * TC-07 | Footer module
 * Social media link গুলোর target আর copyright text যাচাই করা হয়।
 * External site-এ navigate না করে href দেখা হয়েছে, যাতে test flaky না হয়।
 */
test.describe('TC-07 | Footer', () => {
  let app: App;

  test.beforeEach(async ({ page }) => {
    app = new App(page);
    await app.loginAsStandardUser();
  });

  // afterEach — cart reset করে logout, যাতে পরের test পরিষ্কার state পায়।
  test.afterEach(async () => {
    await app.inventory.safeCleanup();
  });

  // TC-07.1 — Positive: তিনটি social link-ই footer-এ আছে
  test('TC-07.1 | Positive: all three social links are present in the footer', async () => {
    await expect(app.inventory.xLink).toBeVisible();
    await expect(app.inventory.facebookLink).toBeVisible();
    await expect(app.inventory.linkedinLink).toBeVisible();
  });

  // TC-07.2 — Positive: X (পুরোনো Twitter) link সঠিক URL-এ যায়
  test('TC-07.2 | Positive: the X (formerly Twitter) link points to x.com', async () => {
    // Twitter → X হওয়ার পর href x.com হয়ে গেছে
    await expect(app.inventory.xLink).toHaveAttribute('href', SOCIAL_LINKS.x);
  });

  // TC-07.3 — Positive: Facebook link সঠিক URL-এ যায়
  test('TC-07.3 | Positive: the Facebook link points to the right URL', async () => {
    await expect(app.inventory.facebookLink).toHaveAttribute('href', SOCIAL_LINKS.facebook);
  });

  // TC-07.4 — Positive: LinkedIn link সঠিক URL-এ যায়
  test('TC-07.4 | Positive: the LinkedIn link points to the right URL', async () => {
    await expect(app.inventory.linkedinLink).toHaveAttribute('href', SOCIAL_LINKS.linkedin);
  });

  // TC-07.5 — Positive: social link গুলো নতুন tab-এ খোলে
  test('TC-07.5 | Positive: the social links open in a new tab', async () => {
    // target="_blank" থাকলে বাইরের site নতুন tab-এ যাবে
    await expect(app.inventory.xLink).toHaveAttribute('target', '_blank');
    await expect(app.inventory.facebookLink).toHaveAttribute('target', '_blank');
    await expect(app.inventory.linkedinLink).toHaveAttribute('target', '_blank');
  });

  // TC-07.6 — Positive: copyright text সঠিক
  test('TC-07.6 | Positive: the copyright text is correct', async () => {
    await expect(app.inventory.footerCopy).toContainText('Sauce Labs. All Rights Reserved');
    await expect(app.inventory.footerCopy).toContainText('Terms of Service');
    await expect(app.inventory.footerCopy).toContainText('Privacy Policy');
  });

  // TC-07.7 — Positive: footer cart আর checkout page-এও থাকে
  test('TC-07.7 | Positive: the footer is present on the cart and checkout pages', async () => {
    await app.inventory.openCart();
    await expect(app.cart.footerCopy).toBeVisible();
    await app.cart.checkout();
    await expect(app.checkoutInfo.footerCopy).toBeVisible();
  });
});
