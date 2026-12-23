# TEST NOTES — SauceDemo (Swag Labs) Automation

> এই file-টাই project-টার entry point। কোন site test হচ্ছে, কী credentials লাগে,
> folder structure কী, আর কোন Playwright command দিয়ে কোন test চালাতে হয় — সব এখানে।

---

## 1. Project Information

| বিষয় | তথ্য |
| --- | --- |
| Project | Automation Assignment 2 — SauceDemo functional automation |
| Application URL | **https://www.saucedemo.com/** |
| Application name | Swag Labs (SauceDemo — Sauce Labs-এর public demo e-commerce site) |
| Framework | Playwright Test (TypeScript) |
| Pattern | Page Object Model (POM) |
| Browser | Chrome (Chromium) only — Firefox ও WebKit config-এ comment করা |
| **Tester** | **Jannatul Miskat Chowdhury** |
| **Tester ID** | **2405207** |
| **Business Analyst (BA)** | **Mridha Md. Nafis Fuad** |
| **Developer** | **IIT-DU** |

---

## 2. Credentials

SauceDemo-তে সব account-এর password একই: **`secret_sauce`**

Login page নিজে **৬টি** username ঘোষণা করে — **ছয়টিই** suite-এ cover করা আছে,
একটিও বাদ নেই। TC-01.21 নিজেই ওই তালিকাটা assert করে, যাতে ভবিষ্যতে site-এ
নতুন user যোগ হলে test ধরতে পারে।

| Username | কী কাজে ব্যবহার করা হয়েছে |
| --- | --- |
| `standard_user` | Main happy-path user — TC-01 … TC-08, TC-10 |
| `locked_out_user` | Login block করা account — negative test (TC-01.8) |
| `problem_user` | ইচ্ছাকৃত bug — defect hunting suite **TC-09** |
| `performance_glitch_user` | ধীরে load হয় — performance boundary test (TC-01.20) |
| `error_user` | Functional error — defect hunting suite **TC-11** |
| `visual_user` | Visual / price mismatch — defect hunting suite **TC-12** |
| `invalid_user` / `invalid_password` | ভুল credential — negative test (site-এর তালিকার বাইরে) |

> **NB:** কোনো credential spec file-এ hardcode করা হয়নি। সব
> [src/data/test-data.ts](src/data/test-data.ts) এর `USERS` object-এ আছে,
> তাই data বদলালে শুধু ওই একটা file edit করলেই হয়।

---

## 3. Folder Structure

```
Automation-Assignment2/
│
├── src/                              ← POM layer (page.ts + page objects)
│   ├── page.ts                       App class — সব page object-এর entry point + helper
│   ├── index.ts                      barrel export (spec গুলো শুধু '../src' থেকেই import করে)
│   ├── pages/
│   │   ├── base.page.ts              BasePage — header, burger menu, footer (common)
│   │   ├── dynamic-catalog.page.ts   DynamicCatalogPage — Lazy Load / Spinner / Slider
│   │   ├── login.page.ts             LoginPage
│   │   ├── inventory.page.ts         InventoryPage — product list + sorting
│   │   ├── product-details.page.ts   ProductDetailsPage
│   │   ├── cart.page.ts              CartPage
│   │   ├── checkout-information.page.ts   Checkout step one
│   │   ├── checkout-overview.page.ts      Checkout step two + price calculation
│   │   └── checkout-complete.page.ts      Order complete page
│   ├── data/
│   │   └── test-data.ts              USERS, PRODUCTS, BOUNDARY, CHECKOUT, PERF_LIMITS, VIEWPORTS
│   └── utils/
│       └── pdf-text.ts               PDF receipt-এর ভেতরের লেখা বের করার helper
│
├── TEST-CASES/                       ← সব spec.ts file
│   ├── 01-login.spec.ts              Login (positive + negative + boundary)
│   ├── 02-inventory.spec.ts          Product list, sorting, cart badge
│   ├── 03-product-details.spec.ts    Product details page
│   ├── 04-cart.spec.ts               Shopping cart
│   ├── 05-checkout.spec.ts           Checkout flow + price calculation
│   ├── 06-navigation-menu.spec.ts    Burger menu + Dynamic Catalog
│   ├── 07-footer.spec.ts             Footer social links
│   ├── 08-session-security.spec.ts   Session ও access control
│   ├── 09-problem-user.spec.ts       problem_user defect hunting
│   ├── 10-record-and-replay.spec.ts  Record & Replay (codegen script)
│   ├── 11-error-user.spec.ts         error_user defect hunting
│   ├── 12-visual-user.spec.ts        visual_user defect hunting
│   ├── 13-pdf-receipt.spec.ts        Generate PDF order — receipt download ও ভেতরের লেখা
│   ├── 14-performance.spec.ts        Page load ও response time (non-functional)
│   ├── 15-accessibility.spec.ts      axe WCAG 2.1 AA scan + keyboard (non-functional)
│   └── 16-responsive.spec.ts         320 / 375 / 1280 px layout (non-functional)
│
├── TEST-REPORT/                      ← সব test result HTML এখানে
│   ├── TR-2026-12-23-saucedemo-functional-nonfunctional.html   Custom test report (main deliverable)
│   ├── playwright-report/index.html              Playwright-এর নিজের HTML report
│   └── test-results.json                         JSON result (report বানাতে ব্যবহার হয়)
│
├── playwright.config.ts
├── package.json
├── README.md                         ← GitHub-এর project overview
└── TEST_NOTES.md                     ← এই file
```

---

## 4. Setup (প্রথমবার একবারই)

```bash
# Dependency install
npm install

# Browser binary download (শুধু Chromium)
npx playwright install chromium
```

---

## 5. Playwright Commands — test case execute করার জন্য

### ৫.১ পুরো suite চালানো

```bash
# সব test — Chrome (Chromium)-এ
npx playwright test
```

### ৫.২ নির্দিষ্ট spec file চালানো

```bash
npx playwright test TEST-CASES/01-login.spec.ts
npx playwright test TEST-CASES/02-inventory.spec.ts
npx playwright test TEST-CASES/03-product-details.spec.ts
npx playwright test TEST-CASES/04-cart.spec.ts
npx playwright test TEST-CASES/05-checkout.spec.ts
npx playwright test TEST-CASES/06-navigation-menu.spec.ts
npx playwright test TEST-CASES/07-footer.spec.ts
npx playwright test TEST-CASES/08-session-security.spec.ts
npx playwright test TEST-CASES/09-problem-user.spec.ts
npx playwright test TEST-CASES/10-record-and-replay.spec.ts
npx playwright test TEST-CASES/11-error-user.spec.ts
npx playwright test TEST-CASES/12-visual-user.spec.ts
npx playwright test TEST-CASES/13-pdf-receipt.spec.ts
```

### ৫.৩ নির্দিষ্ট test case ID বা নাম দিয়ে চালানো

```bash
# একটি test case — ID দিয়ে
npx playwright test -g "TC-01.2"

# একটি পুরো module
npx playwright test -g "TC-05"

# শুধু boundary test গুলো
npx playwright test -g "Boundary"

# শুধু negative test গুলো
npx playwright test -g "Negative"

# শুধু positive / happy-path test গুলো
npx playwright test -g "Positive"
```

### ৫.৪ Browser চোখে দেখে চালানো (headed mode)

> **Rule — headed মানেই full screen।** `--headed`, `--ui` বা `--debug` দিয়ে চালালে
> [playwright.config.ts](playwright.config.ts) আগে screen size মেপে নেয় (macOS-এ Finder,
> Windows-এ PowerShell, Linux-এ `xdpyinfo`; মাপা না গেলে 1920×1080), তারপর তিনটা
> browser-এর window আর viewport পুরো screen জুড়ে খোলে। Headless run-এ device-এর default
> viewport (1280×720) থাকে, কিছুই বদলায় না। অন্য কোনো উপায়ে headed চালালে `HEADED=1` দিন।

```bash
# Browser window খুলে test চলবে
npx playwright test --headed

# একটা একটা করে, ধীরে — কী হচ্ছে বোঝার জন্য সবচেয়ে ভালো
npx playwright test --headed --project=chromium --workers=1

# প্রতিটি action-এর মাঝে ৫০০ms বিরতি
npx playwright test --headed --workers=1 --slow-mo=500
```

### ৫.৫ Debug ও UI mode

```bash
# Playwright UI — test tree, time-travel, locator picker সব এক জায়গায়
npx playwright test --ui

# Inspector দিয়ে step-by-step debug
npx playwright test --debug
npx playwright test TEST-CASES/05-checkout.spec.ts --debug

# শুধু আগের বার fail করা test গুলো আবার চালানো
npx playwright test --last-failed

# Fail হলে retry
npx playwright test --retries=2
```

### ৫.৬ Record and Replay (codegen)

```bash
# RECORD — browser খুলবে, হাতে হাতে কাজ করলে Inspector code generate করবে
npx playwright codegen https://www.saucedemo.com/

# Playwright Test format-এ record করা (spec file হিসেবে সোজা ব্যবহারযোগ্য)
npx playwright codegen https://www.saucedemo.com/ --target=playwright-test

# Record করা code সোজা file-এ লিখতে
npx playwright codegen https://www.saucedemo.com/ -o TEST-CASES/10-record-and-replay.spec.ts

# নির্দিষ্ট browser বা device-এ record
npx playwright codegen --browser=firefox https://www.saucedemo.com/
npx playwright codegen --device="iPhone 13" https://www.saucedemo.com/

# REPLAY — record করা script আবার চালানো
npx playwright test TEST-CASES/10-record-and-replay.spec.ts
npx playwright test TEST-CASES/10-record-and-replay.spec.ts --headed --workers=1
```

> **Record & Replay কীভাবে করা হয়েছে:** `codegen` দিয়ে login → add to cart →
> checkout → finish পুরো flow একবার browser-এ হাতে করা হয়, Inspector-এর generated
> code টাই [TEST-CASES/10-record-and-replay.spec.ts](TEST-CASES/10-record-and-replay.spec.ts)
> এ রাখা হয়েছে (locator গুলো যেমন ছিল তেমন, `data-test` attribute সহ), শুধু শেষে
> assertion হাতে যোগ করা হয়েছে। ওই file-এ ইচ্ছে করেই POM ব্যবহার করা হয়নি —
> recorded script-এর আসল চেহারা যাতে বোঝা যায়। বাকি ৯টা spec POM দিয়ে লেখা।

### ৫.৭ Report দেখা

```bash
# Playwright-এর নিজের HTML report
npx playwright show-report TEST-REPORT/playwright-report

# Custom test report (main deliverable) — browser-এ খুলুন
open TEST-REPORT/TR-2026-12-23-saucedemo-functional-nonfunctional.html

# Trace viewer — fail হওয়া test-এর step-by-step replay
npx playwright show-trace test-results/<test-folder>/trace.zip
```

### ৫.৮ npm script shortcut

```bash
npm test                 # সব test (Chromium)
npm run test:chromium    # একই — project নাম দিয়ে
npm run test:headed      # browser দেখে দেখে
npm run test:ui          # Playwright UI mode
npm run test:login       # শুধু login spec
npm run test:positive    # শুধু positive test
npm run test:negative    # শুধু negative test
npm run test:boundary    # শুধু boundary test
npm run test:record      # codegen চালু করে (record)
npm run test:replay      # recorded script replay
npm run report           # Playwright HTML report খোলে
npm run report:build     # custom TR-*.html report আবার তৈরি করে
```

> **Custom report কীভাবে তৈরি হয়:** `npx playwright test` চালালে
> `TEST-REPORT/test-results.json` তৈরি হয়। তারপর `npm run report:build`
> ([tools/generate-report.mjs](tools/generate-report.mjs)) ওই JSON পড়ে
> `TEST-REPORT/TR-2026-12-23-saucedemo-functional-nonfunctional.html` লেখে। প্রতিটি case-এর
> narrative (severity, prerequisite, expected/actual) আছে
> [tools/report-meta.mjs](tools/report-meta.mjs) এ, আর status/duration/error
> আসে live JSON result থেকে — তাই report কখনো বাসি হয় না।

---

## 6. Test Case Summary

| Module | Spec file | Case | ধরন | শেষ run-এর ফল |
| --- | --- | --- | --- | --- |
| TC-01 Login | `01-login.spec.ts` | 21 | Positive 6 · Negative 12 · Boundary 3 | ২১ pass |
| TC-02 Inventory | `02-inventory.spec.ts` | 23 | Positive 18 · Boundary 2 · Defect check 3 | ২০ pass · **৩ fail (defect)** |
| TC-03 Product Details | `03-product-details.spec.ts` | 10 | Positive 6 · Negative 2 · Boundary 2 | ১০ pass |
| TC-04 Cart | `04-cart.spec.ts` | 12 | Positive 9 · Boundary 3 | ১২ pass |
| TC-05 Checkout | `05-checkout.spec.ts` | 20 | Positive 10 · Negative 5 · Boundary 5 | ২০ pass |
| TC-06 Navigation Menu | `06-navigation-menu.spec.ts` | 20 | Positive 17 · Negative 1 · Defect check 2 | ১৭ pass · **৩ fail (defect)** |
| TC-07 Footer | `07-footer.spec.ts` | 7 | Positive 7 | ৭ pass |
| TC-08 Session & Security | `08-session-security.spec.ts` | 8 | Positive 3 · Negative 4 · Defect check 1 | ৭ pass · **১ fail (defect)** |
| TC-09 problem_user | `09-problem-user.spec.ts` | 7 | Positive 1 · Defect check 6 | ১ pass · **৬ fail (defect)** |
| TC-10 Record & Replay | `10-record-and-replay.spec.ts` | 3 | Recorded flow 3 | ৩ pass |
| TC-11 error_user | `11-error-user.spec.ts` | 9 | Positive 4 · Defect check 5 | ৫ pass · **৪ fail (defect)** |
| TC-12 visual_user | `12-visual-user.spec.ts` | 14 | Positive 5 · Defect check 9 | ৭ pass · **৭ fail (defect)** |
| TC-13 PDF receipt | `13-pdf-receipt.spec.ts` | 10 | Positive 8 · Boundary 2 | ১০ pass |
| TC-14 Performance | `14-performance.spec.ts` | 6 | Positive 4 · Boundary 1 · Defect check 1 | ৫ pass · **১ fail (defect)** |
| TC-15 Accessibility | `15-accessibility.spec.ts` | 6 | Positive 5 · Defect check 1 | ৫ pass · **১ fail (defect)** |
| TC-16 Responsive | `16-responsive.spec.ts` | 5 | Positive 4 · Boundary 1 | ৫ pass |
| **মোট** | **16 spec** | **181** | Positive 107 · Negative 24 · Boundary 19 · Defect check 28 · Recorded 3 | **১৫৫ pass · ২৬ fail (সবই defect)** |

শুধু Chromium-এ চলে — **১৮১টি run**, সময় লাগে প্রায় **২.৫ মিনিট** (৬ worker)।
Fail করা ২৬টি case-এর সবই defect check (TC-06.7 সহ, যেটি Negative হিসেবে লেখা): এগুলো আসল application defect, script-এর ভুল নয়।
এই ২৬টি case-এ **`test.fail()`** দেওয়া আছে — মানে defect থাকা অবস্থায় fail করাটাই "expected"। তাই
Playwright-এর হিসাবে run-টি সবুজ (181 expected, 0 unexpected), CI-ও সবুজ থাকে, আর report-এ এগুলো "Failed" হিসেবেই
defect-সহ দেখায়। কোনো defect fix হলে সেই test pass করবে এবং Playwright "expected to fail, but passed" বলে লাল করবে —
তখন ওই test থেকে `test.fail()` সরিয়ে সাধারণ `test()` করে দিতে হবে।

TC-12.10 (All Items-এ ফিরলে দাম বদলায় কিনা) ১২-০৬ তারিখে fail করত, কিন্তু ১২-২৩ থেকে প্রতিটি run-এ pass করছে —
ওই defect আর reproduce হয় না, তাই এতে `test.fail()` নেই। Reload-এ দাম বদলানো (TC-12.11) এখনো আছে।

**বাদ দেওয়া case (redundant বা অনির্ভরযোগ্য):** TC-01.18 (= TC-06.5), TC-01.22 / 01.23 (= TC-11.1 / 12.1),
TC-02.15 (= TC-06.6), TC-04.6 (= TC-05.18), TC-06.21 (বাইরের site 403 দেয় — environment-নির্ভর; href TC-06.4 দেখে),
TC-08.1 / 08.2 (TC-08.3-এ মিশে গেছে), TC-08.8 (= TC-04.13)। TC-01.20 সরে গিয়ে TC-14.4 হয়েছে।
Case ID বদলানো হয়নি, যাতে পুরোনো report-এর সাথে মেলানো যায়।

> সঠিক সংখ্যা সবসময় [TEST-REPORT/TR-2026-12-23-saucedemo-functional-nonfunctional.html](TEST-REPORT/TR-2026-12-23-saucedemo-functional-nonfunctional.html)
> এ থাকে — ওটা প্রতিবার live JSON result থেকে তৈরি হয়।

---

## 7. Test Design — কী নিয়মে লেখা হয়েছে

### ৭.১ POM structure

- **BasePage** — header (cart badge), burger menu, footer; সব page object এটা inherit করে।
- প্রতিটি screen-এর নিজের page object, locator সব constructor-এ।
- Spec file-এ **একটাও raw CSS selector নেই** (শুধু recorded script ছাড়া) — সব
  interaction page object-এর method দিয়ে।
- `App` class ([src/page.ts](src/page.ts)) — একটা object থেকেই সাতটা page পাওয়া যায়,
  আর `loginAsStandardUser()` / `goToOverviewWith()` এর মতো reusable helper আছে।

### ৭.২ Before-Each / After-Each

- **`beforeEach`** — প্রতিটি test fresh state থেকে শুরু হয়: `App` object তৈরি,
  দরকার হলে login করে নির্দিষ্ট page-এ পৌঁছানো। তাই test গুলো independent,
  যেকোনো order-এ চালানো যায়।
- **`afterEach`** — `BasePage.safeCleanup()` ডাকা হয়: **Reset App State** দিয়ে cart
  খালি করে, **Logout** করে, শেষে `localStorage` মুছে দেয়। SauceDemo cart-এর state
  localStorage-এ রাখে, তাই cleanup না করলে এক test-এর cart আরেক test-এ চলে আসত।
  Cleanup best-effort — এখানে কোনো step fail করলেও test result-এ প্রভাব পড়ে না।

### ৭.২ক Order flow কতদূর পর্যন্ত দেখা হয়েছে

Order শুধু "Thank you for your order!" পর্যন্ত নয় — complete page-এর
**Generate PDF order** button পর্যন্ত automate করা হয়েছে (TC-13):

1. Button টি আছে ও enabled
2. Click করলে সত্যিকারের PDF download হয় (`%PDF-` magic byte, নাম
   `swag-labs-order-<date>_<time>.pdf`)
3. [src/utils/pdf-text.ts](src/utils/pdf-text.ts) দিয়ে PDF-এর ভেতরের লেখা খুলে
   দেখা হয় — buyer-এর নাম, postal code, প্রতিটি item ও তার দাম, order date
4. Receipt-এর **Item total / Tax / Total**, overview page-এর সংখ্যার সাথে হুবহু মেলে,
   আর নিজস্ব ৮% হিসাবের সাথেও মেলানো হয়

### ৭.২খ দাম কোথায় কোথায় যাচাই হয়

দাম চার জায়গায় মেলানো হয়: product card → cart row → checkout overview → PDF receipt।
এর বাইরে দামের **stability** (navigation ও reload-এ বদলায় কিনা) আর
**format** (দুই দশমিক আছে কিনা) আলাদা করে পরীক্ষা করা হয় —
`visual_user`-এ এই দুটোই ভাঙে।

### ৭.৩ Test type

- **Positive / happy path** — valid login, product add, পুরো order complete, sorting।
- **Negative** — ভুল credential, খালি field, locked user, case sensitivity, SQL
  injection-এর মতো string, XSS string, login ছাড়া protected URL, অস্তিত্বহীন product id।
- **Boundary value** — ১ character input, ২৫৬ character input, শুধু space,
  cart-এ ০ item (min) আর ৬ item (max), সবচেয়ে কম ($7.99) আর সবচেয়ে বেশি ($49.99)
  দামের product, sorting-এর প্রথম ও শেষ element, ৩২০ px-এর সবচেয়ে ছোট phone screen।
- **Defect check** — সঠিক behavior assert করে; fail মানেই একটা আসল defect-এর প্রমাণ।
- **Non-functional**
  - *Performance (TC-14)* — page load, login আর order flow-এর প্রতিটি step ৩ সেকেন্ডের মধ্যে;
    `performance_glitch_user`-এর জন্য ১০ সেকেন্ডের boundary। সীমা `PERF_LIMITS`-এ।
  - *Accessibility (TC-15)* — `@axe-core/playwright` দিয়ে WCAG 2.1 A/AA scan (critical/serious
    violation থাকলে fail), Tab order, শুধু keyboard দিয়ে login ও add to cart, h1 heading।
  - *Responsive (TC-16)* — ৩২০ px (min), ৩৭৫ px mobile আর ১২৮০ px desktop-এ layout ও checkout।
  - *Security (TC-01, TC-08)* — SQL/XSS string, protected route, session cookie মুছে যাওয়া,
    জাল cookie দিয়ে login এড়ানো যায় কিনা।

### ৭.৪ Comment

Code-এর সব comment বাংলা-English mix-এ — technical word (locator, boundary,
assertion, POM, timeout) English-এ, ব্যাখ্যা বাংলায়। শুধু *কী* করছে তা নয়,
**কেন** এভাবে করা হয়েছে সেটাও লেখা আছে।

---

## 8. Test Data (src/data/test-data.ts)

| Product | Price |
| --- | --- |
| Sauce Labs Backpack | $29.99 |
| Sauce Labs Bike Light | $9.99 |
| Sauce Labs Bolt T-Shirt | $15.99 |
| Sauce Labs Fleece Jacket | $49.99 (সবচেয়ে বেশি — max boundary) |
| Sauce Labs Onesie | $7.99 (সবচেয়ে কম — min boundary) |
| Test.allTheThings() T-Shirt (Red) | $15.99 |

- Tax rate **৮%** — checkout overview-এর `subtotal + tax = total` যাচাই করতে লাগে।
- Checkout form data: First name `Jannatul`, Last name `Miskat`, Postal code `1207`।

---

## 9. চালানোর সময় যেগুলো মনে রাখতে হবে

1. **Internet লাগবে** — SauceDemo একটা live public site, কোনো local server নেই।
2. **শুধু Chromium-এ ১৮১টি test** চলে — পুরো run-এ প্রায় ২.৫ মিনিট লাগে।
3. **২৬টি test "expected failure" (`test.fail()`)** — এগুলো জানা defect, fail করাই প্রত্যাশিত,
   Playwright expected failure-কেও passed হিসেবে গোনে, তাই run-এর শেষে `181 passed` দেখায় আর exit code 0 দেয়।
   কোন ২৬টি আসলে defect ধরেছে, তা custom report-এ "Failed" হিসেবে আলাদা করে দেখা যায়।
   TC-09 (problem_user), TC-11 (error_user), TC-12 (visual_user) ছাড়াও `standard_user`-এ
   TC-02.21–02.23 (sort মনে থাকে না), TC-06.7 (Reset App State), TC-06.19 ও TC-06.20 (Lazy Load-এর শেষ নেই),
   আর TC-08.11 (cookie দিয়ে login এড়ানো), TC-14.6 (glitch user ধীর), TC-15.6 (h1 নেই)।
   কোনো test "expected to fail, but passed" দেখালে বুঝবেন সেই defect fix হয়েছে — `test.fail()` সরিয়ে দিন।
4. **TC-12.12 (price format)** — `visual_user`-এর দাম random বলে কখনো `$23.2` আসে, কখনো আসে না।
   তাই সর্বোচ্চ ১৫ বার load করে (৯০টি দাম) দেখা হয়, প্রথম ভাঙা দাম পেলেই থামে — এতে
   expected failure হিসেবে test-টি নির্ভরযোগ্য থাকে।
5. `performance_glitch_user` ইচ্ছে করেই ধীর, তাই config-এ test timeout **60s** আর
   expect timeout **10s** রাখা হয়েছে।
6. Fail হলে **screenshot + video** আপনাআপনি save হয় `test-results/` ফোল্ডারে,
   আর retry হলে trace-ও।
7. TC-13-এ PDF **download** হয়, তাই ওই suite চালানোর সময় Playwright-এর
   download handling দরকার — কোনো বাড়তি setup লাগে না, file গুলো temp-এ থাকে।

---

## 10. Report

| Report | Path | ভাষা |
| --- | --- | --- |
| Custom test report (main) | `TEST-REPORT/TR-2026-12-23-saucedemo-functional-nonfunctional.html` | English |
| Report generator | `tools/generate-report.mjs` + `tools/report-meta.mjs` | — |
| Playwright HTML report | `TEST-REPORT/playwright-report/index.html` | English |
| JSON result | `TEST-REPORT/test-results.json` | — |

Custom report-এ আছে: KPI, module ও test-type wise coverage, cross-browser
comparison, price calculation check, ৬টি defect-এর বিস্তারিত, business decision
দরকার এমন ৫টি observation, প্রতিটি case-এর Expected vs Actual (fail হলে বাংলায়
analysis সহ), আর sign-off section। Pass/Fail/Positive/Negative/Boundary filter,
dark-light mode আর "Download PDF" — সব কাজ করে।

**শেষ run (০৬ ডিসেম্বর ২০২৬):** ১৩৬ case · ১২২ pass · ১৪ fail ·
১২টি defect, যার মধ্যে ৪টি Critical/P1 (purchase funnel বন্ধ করে দেয়) আর
১টি pricing mismatch (`visual_user` এ list-এ এক দাম, cart-এ আরেক দাম)।

---

*Prepared by: **Jannatul Miskat Chowdhury** (QA Tester, ID: 2405207) · BA: **Mridha Md. Nafis Fuad** · Developer: **IIT-DU***
