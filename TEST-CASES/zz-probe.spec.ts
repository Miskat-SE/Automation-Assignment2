import { test } from '@playwright/test';
test.use({ viewport: { width: 375, height: 667 } });
test('probe', async ({ page }) => {
  await page.goto('/'); await page.fill('#user-name','standard_user'); await page.fill('#password','secret_sauce'); await page.click('#login-button');
  await page.waitForSelector('.inventory_item');
  const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, cols: new Set([...document.querySelectorAll('.inventory_item')].map(e => Math.round(e.getBoundingClientRect().left))).size, menu: !!document.querySelector('#react-burger-menu-btn'), cartVisible: (document.querySelector('.shopping_cart_link') as HTMLElement).getBoundingClientRect().right }));
  console.log('MOBILE', JSON.stringify(m));
  await page.setViewportSize({ width: 1280, height: 720 });
  const d = await page.evaluate(() => new Set([...document.querySelectorAll('.inventory_item')].map(e => Math.round(e.getBoundingClientRect().left))).size);
  console.log('DESKTOP cols', d);
  // glitch timing
  await page.click('#react-burger-menu-btn'); await page.click('#logout_sidebar_link');
  let t = Date.now(); await page.fill('#user-name','performance_glitch_user'); await page.fill('#password','secret_sauce'); await page.click('#login-button'); await page.waitForSelector('.inventory_item'); console.log('GLITCH login', Date.now()-t);
  t = Date.now(); await page.click('[data-test="add-to-cart-sauce-labs-backpack"]'); await page.click('.shopping_cart_link'); await page.click('#checkout');
  await page.fill('#first-name','a'); await page.fill('#last-name','b'); await page.fill('#postal-code','1'); await page.click('#continue'); await page.click('#finish'); await page.waitForSelector('.complete-header'); console.log('GLITCH order', Date.now()-t);
  await page.click('#react-burger-menu-btn'); await page.click('#reset_sidebar_link'); await page.click('#logout_sidebar_link');
  t = Date.now(); await page.fill('#user-name','standard_user'); await page.fill('#password','secret_sauce'); await page.click('#login-button'); await page.waitForSelector('.inventory_item'); console.log('STD login', Date.now()-t);
});
