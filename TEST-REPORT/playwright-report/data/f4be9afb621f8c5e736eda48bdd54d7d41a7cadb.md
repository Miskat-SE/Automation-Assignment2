# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 14-performance.spec.ts >> TC-14 | Performance >> TC-14.6 | Defect check: performance_glitch_user should sign in as fast as standard_user
- Location: TEST-CASES/14-performance.spec.ts:85:8

# Error details

```
Error: login লেগেছে 5160 ms, সীমা 3000 ms

expect(received).toBeLessThan(expected)

Expected: < 3000
Received:   5160
```

# Page snapshot

```yaml
- generic [ref=e3]:
  - generic [ref=e4]:
    - banner [ref=e5]:
      - generic [ref=e6]:
        - generic [ref=e7]:
          - button "Open Menu" [ref=e8] [cursor=pointer]
          - img "Open Menu" [ref=e9]
        - generic [ref=e10]: Swag Labs
        - button "Cart, empty" [ref=e13]
      - generic [ref=e14]:
        - generic [ref=e15]: Products
        - generic [ref=e17] [cursor=pointer]:
          - generic [ref=e18]: Name (A to Z)
          - combobox "Sort products" [ref=e19]:
            - option "Name (A to Z)" [selected]
            - option "Name (Z to A)"
            - option "Price (low to high)"
            - option "Price (high to low)"
    - main [ref=e20]:
      - generic [ref=e23]:
        - generic [ref=e24]:
          - button "View details for Sauce Labs Backpack" [ref=e26] [cursor=pointer]:
            - img "Sauce Labs Backpack" [ref=e27]
          - generic [ref=e28]:
            - generic [ref=e29]:
              - button "View details for Sauce Labs Backpack" [ref=e30] [cursor=pointer]:
                - generic [ref=e31]: Sauce Labs Backpack
              - generic [ref=e32]: carry.allTheThings() with the sleek, streamlined Sly Pack that melds uncompromising style with unequaled laptop and tablet protection.
            - generic [ref=e33]:
              - generic [ref=e34]: $29.99
              - button "Add to cart" [ref=e35] [cursor=pointer]
        - generic [ref=e36]:
          - button "View details for Sauce Labs Bike Light" [ref=e38] [cursor=pointer]:
            - img "Sauce Labs Bike Light" [ref=e39]
          - generic [ref=e40]:
            - generic [ref=e41]:
              - button "View details for Sauce Labs Bike Light" [ref=e42] [cursor=pointer]:
                - generic [ref=e43]: Sauce Labs Bike Light
              - generic [ref=e44]: A red light isn't the desired state in testing but it sure helps when riding your bike at night. Water-resistant with 3 lighting modes, 1 AAA battery included.
            - generic [ref=e45]:
              - generic [ref=e46]: $9.99
              - button "Add to cart" [ref=e47] [cursor=pointer]
        - generic [ref=e48]:
          - button "View details for Sauce Labs Bolt T-Shirt" [ref=e50] [cursor=pointer]:
            - img "Sauce Labs Bolt T-Shirt" [ref=e51]
          - generic [ref=e52]:
            - generic [ref=e53]:
              - button "View details for Sauce Labs Bolt T-Shirt" [ref=e54] [cursor=pointer]:
                - generic [ref=e55]: Sauce Labs Bolt T-Shirt
              - generic [ref=e56]: Get your testing superhero on with the Sauce Labs bolt T-shirt. From American Apparel, 100% ringspun combed cotton, heather gray with red bolt.
            - generic [ref=e57]:
              - generic [ref=e58]: $15.99
              - button "Add to cart" [ref=e59] [cursor=pointer]
        - generic [ref=e60]:
          - button "View details for Sauce Labs Fleece Jacket" [ref=e62] [cursor=pointer]:
            - img "Sauce Labs Fleece Jacket" [ref=e63]
          - generic [ref=e64]:
            - generic [ref=e65]:
              - button "View details for Sauce Labs Fleece Jacket" [ref=e66] [cursor=pointer]:
                - generic [ref=e67]: Sauce Labs Fleece Jacket
              - generic [ref=e68]: It's not every day that you come across a midweight quarter-zip fleece jacket capable of handling everything from a relaxing day outdoors to a busy day at the office.
            - generic [ref=e69]:
              - generic [ref=e70]: $49.99
              - button "Add to cart" [ref=e71] [cursor=pointer]
        - generic [ref=e72]:
          - button "View details for Sauce Labs Onesie" [ref=e74] [cursor=pointer]:
            - img "Sauce Labs Onesie" [ref=e75]
          - generic [ref=e76]:
            - generic [ref=e77]:
              - button "View details for Sauce Labs Onesie" [ref=e78] [cursor=pointer]:
                - generic [ref=e79]: Sauce Labs Onesie
              - generic [ref=e80]: Rib snap infant onesie for the junior automation engineer in development. Reinforced 3-snap bottom closure, two-needle hemmed sleeved and bottom won't unravel.
            - generic [ref=e81]:
              - generic [ref=e82]: $7.99
              - button "Add to cart" [ref=e83] [cursor=pointer]
        - generic [ref=e84]:
          - button "View details for Test.allTheThings() T-Shirt (Red)" [ref=e86] [cursor=pointer]:
            - img "Test.allTheThings() T-Shirt (Red)" [ref=e87]
          - generic [ref=e88]:
            - generic [ref=e89]:
              - button "View details for Test.allTheThings() T-Shirt (Red)" [ref=e90] [cursor=pointer]:
                - generic [ref=e91]: Test.allTheThings() T-Shirt (Red)
              - generic [ref=e92]: This classic Sauce Labs t-shirt is perfect to wear when cozying up to your keyboard to automate a few tests. Super-soft and comfy ringspun combed cotton.
            - generic [ref=e93]:
              - generic [ref=e94]: $15.99
              - button "Add to cart" [ref=e95] [cursor=pointer]
  - contentinfo [ref=e96]:
    - list [ref=e97]:
      - listitem [ref=e98]:
        - link "X" [ref=e99] [cursor=pointer]:
          - /url: https://x.com/saucelabs
      - listitem [ref=e100]:
        - link "Facebook" [ref=e101] [cursor=pointer]:
          - /url: https://www.facebook.com/saucelabs
      - listitem [ref=e102]:
        - link "LinkedIn" [ref=e103] [cursor=pointer]:
          - /url: https://www.linkedin.com/company/sauce-labs/
    - generic [ref=e104]: © 2026 Sauce Labs. All Rights Reserved. Terms of Service | Privacy Policy
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | import { App, USERS, PRODUCTS, CHECKOUT, PERF_LIMITS } from '../src';
  3  | 
  4  | /**
  5  |  * TC-14 | Performance (non-functional)
  6  |  * Page load আর response time নির্দিষ্ট সীমার মধ্যে আছে কিনা।
  7  |  * সীমাগুলো test-data.ts-এর PERF_LIMITS-এ — public site বলে উদার রাখা হয়েছে।
  8  |  * performance_glitch_user ইচ্ছে করেই ধীর, তাই তার জন্য আলাদা boundary।
  9  |  */
  10 | test.describe('TC-14 | Performance', () => {
  11 |   // test.fail() = জানা defect, এখনো আছে বলে test fail করাই প্রত্যাশিত (CI সবুজ থাকে)।
  12 |   // Defect fix হলে test pass করবে, Playwright সেটাকে "expected to fail, but passed" বলে
  13 |   // লাল করবে — তখন test.fail() সরিয়ে সাধারণ test() করে দিতে হবে।
  14 |   let app: App;
  15 | 
  16 |   test.beforeEach(async ({ page }) => {
  17 |     app = new App(page);
  18 |   });
  19 | 
  20 |   test.afterEach(async () => {
  21 |     await app.inventory.safeCleanup();
  22 |   });
  23 | 
  24 |   /** Login click থেকে Products page পর্যন্ত কত ms লাগে. */
  25 |   async function timedLogin(username: string): Promise<number> {
  26 |     await app.login.goto();
  27 |     const started = Date.now();
  28 |     await app.login.login(username, USERS.standard.password);
  29 |     await app.inventory.expectLoaded();
  30 |     return Date.now() - started;
  31 |   }
  32 | 
  33 |   // TC-14.1 — Positive: login page নির্ধারিত সময়ের মধ্যে load হয়
  34 |   test('TC-14.1 | Positive: the login page loads within 3 seconds', async ({ page }) => {
  35 |     await page.goto('/');
  36 |     // Browser-এর নিজের Navigation Timing — network সহ আসল load সময়
  37 |     const domReady = await page.evaluate(() => {
  38 |       const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
  39 |       return nav.domContentLoadedEventEnd;
  40 |     });
  41 |     expect(domReady).toBeLessThan(PERF_LIMITS.pageLoad);
  42 |   });
  43 | 
  44 |   // TC-14.2 — Positive: standard_user-এর login দ্রুত শেষ হয়
  45 |   test('TC-14.2 | Positive: standard_user reaches the Products page within 3 seconds', async () => {
  46 |     const elapsed = await timedLogin(USERS.standard.username);
  47 |     expect(elapsed).toBeLessThan(PERF_LIMITS.login);
  48 |   });
  49 | 
  50 |   // TC-14.3 — Positive: order flow-এর প্রতিটি page বদল নির্ধারিত সময়ের মধ্যে হয়
  51 |   test('TC-14.3 | Positive: every step of the order flow responds within 3 seconds', async () => {
  52 |     await timedLogin(USERS.standard.username);
  53 |     const steps: [string, () => Promise<void>][] = [
  54 |       ['open cart', async () => { await app.inventory.addItemToCart(PRODUCTS.backpack.name); await app.inventory.openCart(); await app.cart.expectLoaded(); }],
  55 |       ['checkout step one', async () => { await app.cart.checkout(); await app.checkoutInfo.expectLoaded(); }],
  56 |       ['checkout overview', async () => { await app.checkoutInfo.submitInformation(CHECKOUT.firstName, CHECKOUT.lastName, CHECKOUT.postalCode); await app.checkoutOverview.expectLoaded(); }],
  57 |       ['order complete', async () => { await app.checkoutOverview.finish(); await app.checkoutComplete.expectOrderComplete(); }],
  58 |     ];
  59 |     const slow: string[] = [];
  60 |     for (const [name, step] of steps) {
  61 |       const started = Date.now();
  62 |       await step();
  63 |       const elapsed = Date.now() - started;
  64 |       if (elapsed >= PERF_LIMITS.navigation) slow.push(`${name}: ${elapsed} ms`);
  65 |     }
  66 |     expect(slow, `ধীর step: ${slow.join(', ')}`).toEqual([]);
  67 |   });
  68 | 
  69 |   // TC-14.4 — Boundary: performance_glitch_user ধীর, তবে সহনীয় সর্বোচ্চ সীমার মধ্যে
  70 |   test('TC-14.4 | Boundary: performance_glitch_user signs in within the 10 second ceiling', async () => {
  71 |     const elapsed = await timedLogin(USERS.glitch.username);
  72 |     console.log(`performance_glitch_user login time: ${elapsed} ms`);
  73 |     expect(elapsed).toBeLessThan(PERF_LIMITS.glitchLoginMax);
  74 |   });
  75 | 
  76 |   // TC-14.5 — Positive: performance_glitch_user পুরো order শেষ করতে পারে
  77 |   test('TC-14.5 | Positive: performance_glitch_user can complete an order end to end', async () => {
  78 |     await timedLogin(USERS.glitch.username);
  79 |     await app.goToOverviewWith([PRODUCTS.backpack.name]);
  80 |     await app.checkoutOverview.finish();
  81 |     await app.checkoutComplete.expectOrderComplete();
  82 |   });
  83 | 
  84 |   // TC-14.6 — Defect check: glitch user-এরও সাধারণ user-এর মতো ৩ সেকেন্ডে login হওয়া উচিত
  85 |   test.fail('TC-14.6 | Defect check: performance_glitch_user should sign in as fast as standard_user', async () => {
  86 |     const elapsed = await timedLogin(USERS.glitch.username);
> 87 |     expect(elapsed, `login লেগেছে ${elapsed} ms, সীমা ${PERF_LIMITS.login} ms`).toBeLessThan(PERF_LIMITS.login);
     |                                                                                 ^ Error: login লেগেছে 5160 ms, সীমা 3000 ms
  88 |   });
  89 | });
  90 | 
```