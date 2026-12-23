import { test, expect } from '@playwright/test';
import { App, PRODUCTS, CHECKOUT, TAX_RATE, isPdf, extractPdfText, normalisePdfText } from '../src';

/**
 * TC-13 | Order receipt (Generate PDF order)
 * Order complete page-এ "Generate PDF order" button থেকে যে receipt নামে,
 * সেটাই order flow-এর শেষ ধাপ। শুধু file নামল কিনা তা নয় —
 * PDF-এর ভেতরের লেখা খুলে buyer, item, price আর total পর্যন্ত মিলিয়ে দেখা হয়।
 */
test.describe('TC-13 | Order receipt PDF', () => {
  let app: App;

  test.beforeEach(async ({ page }) => {
    app = new App(page);
    await app.loginAsStandardUser();
  });

  // afterEach — cart reset করে logout, যাতে পরের test পরিষ্কার state পায়।
  test.afterEach(async () => {
    await app.inventory.safeCleanup();
  });

  // TC-13.1 — complete page-এ PDF button টি আছে ও enabled
  test('TC-13.1 | Positive: the complete page offers a Generate PDF order button', async () => {
    await app.goToOverviewWith([PRODUCTS.backpack.name]);
    await app.checkoutOverview.finish();
    await app.checkoutComplete.expectOrderComplete();
    await expect(app.checkoutComplete.generatePdfButton).toBeVisible();
    await expect(app.checkoutComplete.generatePdfButton).toBeEnabled();
    await expect(app.checkoutComplete.generatePdfButton).toHaveText('Generate PDF order');
  });

  // TC-13.2 — button চাপলে সত্যিকারের PDF file download হয়
  test('TC-13.2 | Positive: the button downloads a real PDF file', async () => {
    await app.goToOverviewWith([PRODUCTS.backpack.name]);
    await app.checkoutOverview.finish();
    const { filename, buffer } = await app.checkoutComplete.downloadOrderPdf();
    // File-এর নাম swag-labs-order-<date>_<time>.pdf ধরনের হওয়ার কথা
    expect(filename).toMatch(/^swag-labs-order-\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}\.pdf$/);
    // %PDF- magic byte না থাকলে ওটা PDF নয়, শুধু নাম PDF
    expect(isPdf(buffer), 'file-টি আসলে PDF নয়').toBe(true);
    expect(buffer.length).toBeGreaterThan(1000);
  });

  // TC-13.3 — receipt-এ buyer-এর দেওয়া তথ্য থাকতে হবে
  test('TC-13.3 | Positive: the receipt carries the buyer information', async () => {
    await app.goToOverviewWith([PRODUCTS.backpack.name]);
    await app.checkoutOverview.finish();
    const { buffer } = await app.checkoutComplete.downloadOrderPdf();
    const text = normalisePdfText(extractPdfText(buffer));
    expect(text).toContain('Swag Labs');
    expect(text).toContain('Order Receipt');
    // Checkout form-এ যা দেওয়া হয়েছিল, receipt-এ হুবহু তাই থাকা উচিত
    expect(text).toContain(`${CHECKOUT.firstName} ${CHECKOUT.lastName}`);
    expect(text).toContain(CHECKOUT.postalCode);
  });

  // TC-13.4 — কেনা প্রতিটি product নাম ও দাম সহ receipt-এ থাকে
  test('TC-13.4 | Positive: every ordered item appears with its price', async () => {
    const ordered = [PRODUCTS.backpack, PRODUCTS.bikeLight];
    await app.goToOverviewWith(ordered.map((p) => p.name));
    await app.checkoutOverview.finish();
    const { buffer } = await app.checkoutComplete.downloadOrderPdf();
    const text = normalisePdfText(extractPdfText(buffer));
    for (const product of ordered) {
      expect(text, `${product.name} receipt-এ নেই`).toContain(product.name);
      expect(text, `${product.name}-এর দাম receipt-এ নেই`).toContain(`$${product.price}`);
    }
  });

  // TC-13.5 — receipt-এর Item total / Tax / Total, overview page-এর সাথে মিলতে হবে
  test('TC-13.5 | Positive: the receipt totals match the overview page', async () => {
    await app.goToOverviewWith([PRODUCTS.backpack.name, PRODUCTS.bikeLight.name]);
    // আগে screen থেকে সংখ্যা তিনটি নেওয়া হচ্ছে, তারপর PDF-এর সাথে মেলানো হবে
    const subtotal = await app.checkoutOverview.subtotal();
    const tax = await app.checkoutOverview.tax();
    const total = await app.checkoutOverview.total();
    await app.checkoutOverview.finish();
    const { buffer } = await app.checkoutComplete.downloadOrderPdf();
    const text = normalisePdfText(extractPdfText(buffer));
    expect(text).toContain('Item total');
    expect(text).toContain(`$${subtotal.toFixed(2)}`);
    expect(text).toContain('Tax');
    expect(text).toContain(`$${tax.toFixed(2)}`);
    expect(text).toContain('Total');
    expect(text).toContain(`$${total.toFixed(2)}`);
  });

  // TC-13.6 — receipt-এর নিজের হিসাবও সঠিক: subtotal + ৮% tax = total
  test('TC-13.6 | Positive: the receipt maths is internally correct', async () => {
    const ordered = [PRODUCTS.fleeceJacket, PRODUCTS.redTshirt, PRODUCTS.onesie];
    await app.goToOverviewWith(ordered.map((p) => p.name));
    await app.checkoutOverview.finish();
    const { buffer } = await app.checkoutComplete.downloadOrderPdf();
    const text = normalisePdfText(extractPdfText(buffer));
    const expectedSubtotal = ordered.reduce((sum, p) => sum + p.price, 0);
    const expectedTax = Number((expectedSubtotal * TAX_RATE).toFixed(2));
    const expectedTotal = Number((expectedSubtotal + expectedTax).toFixed(2));
    expect(text).toContain(`$${expectedSubtotal.toFixed(2)}`);
    expect(text).toContain(`$${expectedTax.toFixed(2)}`);
    expect(text).toContain(`$${expectedTotal.toFixed(2)}`);
  });

  // TC-13.7 — Boundary (max): ছয়টি item-এর receipt-এও সব কিছু থাকে
  test('TC-13.7 | Boundary (max): a six item order produces a complete receipt', async () => {
    const all = Object.values(PRODUCTS);
    await app.goToOverviewWith(all.map((p) => p.name));
    await app.checkoutOverview.finish();
    const { buffer } = await app.checkoutComplete.downloadOrderPdf();
    const text = normalisePdfText(extractPdfText(buffer));
    for (const product of all) expect(text, `${product.name} নেই`).toContain(product.name);
    const subtotal = all.reduce((sum, p) => sum + p.price, 0);
    expect(text).toContain(`$${subtotal.toFixed(2)}`);
  });

  // TC-13.8 — receipt-এ order-এর তারিখ থাকে
  test('TC-13.8 | Positive: the receipt shows the order date', async () => {
    await app.goToOverviewWith([PRODUCTS.onesie.name]);
    await app.checkoutOverview.finish();
    const { buffer } = await app.checkoutComplete.downloadOrderPdf();
    const text = normalisePdfText(extractPdfText(buffer));
    expect(text).toContain('ORDER DETAILS');
    expect(text).toContain('Order Date');
    // "December 6, 2026 at 11:27 AM" ধরনের তারিখ থাকার কথা
    expect(text).toMatch(/\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},\s+\d{4}\b/);
  });

  // TC-13.9 — Boundary (min): খালি cart-এর order-এও receipt তৈরি হয় কিনা
  test('TC-13.9 | Boundary (min): an empty order still produces a receipt', async () => {
    await app.inventory.openCart();
    await app.cart.expectItemCount(0);
    await app.cart.checkout();
    await app.checkoutInfo.submitInformation(CHECKOUT.firstName, CHECKOUT.lastName, CHECKOUT.postalCode);
    await app.checkoutOverview.finish();
    await app.checkoutComplete.expectOrderComplete();
    const { buffer } = await app.checkoutComplete.downloadOrderPdf();
    // কোনো item ছাড়াই receipt নামে — behaviour টুকু নথিভুক্ত করা হচ্ছে
    expect(isPdf(buffer)).toBe(true);
    const text = normalisePdfText(extractPdfText(buffer));
    expect(text).toContain('Order Receipt');
    expect(text).toContain('$0.00');
  });

  // TC-13.10 — পরপর দুইবার চাপলে দুইবারই receipt নামে
  test('TC-13.10 | Positive: the receipt can be downloaded more than once', async () => {
    await app.goToOverviewWith([PRODUCTS.bikeLight.name]);
    await app.checkoutOverview.finish();
    const first = await app.checkoutComplete.downloadOrderPdf();
    const second = await app.checkoutComplete.downloadOrderPdf();
    expect(isPdf(first.buffer)).toBe(true);
    expect(isPdf(second.buffer)).toBe(true);
    // দুইবারই একই order, তাই ভেতরের লেখা একই হওয়া উচিত
    expect(normalisePdfText(extractPdfText(second.buffer)))
      .toContain(PRODUCTS.bikeLight.name);
  });
});
