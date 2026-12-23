<div align="center">

# Swag Labs (SauceDemo) Test Automation

**End-to-end functional and non-functional test suite for [saucedemo.com](https://www.saucedemo.com/), built with Playwright and TypeScript.**

[![Playwright Tests](https://github.com/Miskat-SE/Automation-Assignment2/actions/workflows/playwright.yml/badge.svg)](https://github.com/Miskat-SE/Automation-Assignment2/actions/workflows/playwright.yml)
![Playwright](https://img.shields.io/badge/Playwright-1.65-2EAD33?logo=playwright&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-LTS-339933?logo=nodedotjs&logoColor=white)
![axe-core](https://img.shields.io/badge/a11y-axe--core-663399)
![Browser](https://img.shields.io/badge/browser-Chrome%20(Chromium)-4285F4?logo=googlechrome&logoColor=white)

**181 test cases** · **16 modules** · **Chrome (Chromium)** · **Page Object Model**

</div>

---

## Highlights

- **Full shopper journey covered**: login, catalog, product details, cart, three-step checkout, and the downloadable PDF receipt (parsed and verified line by line).
- **Functional and non-functional**: performance limits, WCAG 2.1 AA accessibility scans, keyboard-only use, responsive layouts from 320 px to desktop, and session security.
- **Every test persona tested**: all six published accounts, including the intentionally broken `problem_user`, `error_user`, `visual_user` and `performance_glitch_user`.
- **Defects as evidence**: "Defect check" cases assert the correct behavior; the 26 that expose live bugs are marked `test.fail()`, keeping CI green while still documenting every defect.
- **Clean architecture**: page objects own every locator, one file owns all test data, and no spec contains a raw selector (except the recorded codegen script).

## Tech stack

| Technology | Purpose |
| --- | --- |
| [Playwright Test](https://playwright.dev/) | Test runner, browser automation, assertions, tracing, HTML reporter |
| [TypeScript](https://www.typescriptlang.org/) | Type-safe specs, page objects and test data |
| [Node.js](https://nodejs.org/) | Runtime for the suite and the report generator |
| [@axe-core/playwright](https://github.com/dequelabs/axe-core-npm) | Automated WCAG 2.1 A/AA accessibility scans |
| Playwright codegen | Record and replay of key user journeys |
| Custom PDF text extractor | Reads the order receipt PDF to verify buyer, items and totals |
| [GitHub Actions](https://docs.github.com/actions) | CI on every push and pull request, report uploaded as an artifact |
| Chrome (Chromium) | Target browser; Firefox and WebKit projects are kept in the config, commented out |

## Project structure

```text
Automation-Assignment2/
├── .github/
│   └── workflows/
│       └── playwright.yml          # CI: install Chromium, run the suite, upload report
├── src/                            # Framework layer (Page Object Model)
│   ├── pages/
│   │   ├── base.page.ts            # Shared header, burger menu, footer, cleanup
│   │   ├── login.page.ts
│   │   ├── inventory.page.ts
│   │   ├── product-details.page.ts
│   │   ├── cart.page.ts
│   │   ├── checkout-information.page.ts
│   │   ├── checkout-overview.page.ts
│   │   ├── checkout-complete.page.ts
│   │   └── dynamic-catalog.page.ts # Lazy Load, Spinner, Slider pages
│   ├── data/
│   │   └── test-data.ts            # Users, products, boundaries, limits, viewports
│   ├── utils/
│   │   └── pdf-text.ts             # PDF receipt text extraction
│   ├── page.ts                     # App facade: one object exposes every page
│   └── index.ts                    # Barrel export used by all specs
├── TEST-CASES/                     # 16 spec files, one per module
│   ├── 01-login.spec.ts
│   ├── 02-inventory.spec.ts
│   ├── 03-product-details.spec.ts
│   ├── 04-cart.spec.ts
│   ├── 05-checkout.spec.ts
│   ├── 06-navigation-menu.spec.ts
│   ├── 07-footer.spec.ts
│   ├── 08-session-security.spec.ts
│   ├── 09-problem-user.spec.ts
│   ├── 10-record-and-replay.spec.ts
│   ├── 11-error-user.spec.ts
│   ├── 12-visual-user.spec.ts
│   ├── 13-pdf-receipt.spec.ts
│   ├── 14-performance.spec.ts
│   ├── 15-accessibility.spec.ts
│   └── 16-responsive.spec.ts
├── TEST-REPORT/                    # Generated: HTML report, JSON results, test report
├── tools/
│   ├── generate-report.mjs         # Builds the custom HTML test report from JSON
│   └── report-meta.mjs             # Severity, preconditions and expected results per case
├── playwright.config.ts            # Browsers, reporters, timeouts, headed full-screen rule
├── TEST_NOTES.md                   # Detailed run guide and test design notes
└── package.json                    # npm scripts
```

## Test coverage

| # | Module | Cases | Focus |
| --- | --- | ---: | --- |
| 01 | Login | 21 | Valid and invalid credentials, validation, locked user, input hardening, Enter key |
| 02 | Inventory | 23 | Product cards, add and remove, cart badge, sorting, price format and stability |
| 03 | Product details | 10 | Open by name or image, add and remove, invalid product id |
| 04 | Cart | 12 | Contents, quantity, removal, Continue Shopping, persistence |
| 05 | Checkout | 20 | Form validation, 8% tax math, totals, cancel paths, payment and shipping info |
| 06 | Navigation menu | 20 | Menu items, Reset App State, Dynamic Catalog (Lazy Load, Spinner, Slider) |
| 07 | Footer | 7 | Social links and copyright |
| 08 | Session and security | 8 | Protected routes, session cookie, forged cookie, unknown URLs |
| 09 | `problem_user` | 7 | Broken images, sort, remove, form fields, order completion |
| 10 | Record and replay | 3 | Codegen-recorded journeys |
| 11 | `error_user` | 9 | Cart and checkout functional errors |
| 12 | `visual_user` | 14 | Wrong prices, layout overlap, image and formatting defects |
| 13 | PDF receipt | 10 | Real PDF download, buyer data, items, totals, order date |
| 14 | Performance | 6 | Page load, login and order-flow response limits, slow persona |
| 15 | Accessibility | 6 | axe WCAG 2.1 AA scans, tab order, keyboard-only flow, headings |
| 16 | Responsive | 5 | 320 px, 375 px and 1280 px layouts, mobile checkout |
| | **Total** | **181** | |

**By test type:** 107 positive (incl. 1 smoke) · 24 negative · 19 boundary · 28 defect checks · 3 recorded flows.

**Design techniques:** equivalence partitioning, boundary value analysis (1 and 256 characters, 0 and 6 cart items, cheapest and most expensive product, 320 px screen), error guessing (SQL injection and XSS strings), state transition, and persona-based testing.

## Getting started

**Prerequisites:** Node.js LTS and npm.

```bash
git clone https://github.com/Miskat-SE/Automation-Assignment2.git
cd Automation-Assignment2
npm ci
npx playwright install --with-deps chromium
```

No `.env` file is needed: the target site and its demo accounts are public (password `secret_sauce` for every user).

## Running tests

| Command | What it does |
| --- | --- |
| `npm test` | Run all 181 cases on Chrome (Chromium) |
| `npm run test:headed` | Watch the browser; headed runs open full screen automatically |
| `npm run test:ui` | Playwright UI mode with time-travel debugging |
| `npm run test:positive` | Only positive cases (also `test:negative`, `test:boundary`) |
| `npx playwright test TEST-CASES/15-accessibility.spec.ts` | Run a single module |
| `npx playwright test -g "TC-05.13"` | Run a single case by ID |
| `npm run test:record` | Record a new journey with codegen |
| `npm run test:failed` | Rerun only the cases that failed last time |

## Reports

| Report | How to open |
| --- | --- |
| Playwright HTML report (screenshots, videos, traces on failure) | `npm run report` |
| Custom test report (`TEST-REPORT/TR-*.html`) | `npm run report:build`, then open the file |
| CI report | Download the `playwright-report` artifact from the GitHub Actions run |

## Defects found

The latest run (Chromium) passed **155** of 181 cases. The other **26 are known defects**: each is marked with `test.fail()`, so it is reported as an expected failure and CI stays green. If a defect gets fixed, its test passes unexpectedly and CI turns red, which signals that the `test.fail()` marker should be removed. Examples:

- **Security:** a hand-made `session-username` cookie opens the store without a password.
- **`standard_user`:** the sort choice resets after navigation; Reset App State leaves buttons reading "Remove"; Lazy Load repeats products and never ends.
- **`problem_user` / `error_user`:** remove, sort, Last Name field and order completion fail.
- **`visual_user`:** prices change on reload, the charged price differs from the shown price, and the cart icon overlaps the sort control.
- **Performance and accessibility:** `performance_glitch_user` takes about 5 s to sign in; no page has a level-one heading.

## Framework design

- **Page Object Model.** `BasePage` holds the shared header, menu and footer; every screen extends it. The `App` facade in `src/page.ts` exposes all pages plus helpers such as `loginAsStandardUser()` and `goToOverviewWith()`.
- **Isolated tests.** `beforeEach` signs in and opens the target page; `afterEach` resets app state, logs out and clears localStorage, so cases run in any order and in parallel.
- **Single source of test data.** Credentials, products, boundary strings, performance limits and viewports all live in `src/data/test-data.ts`.
- **Headed full-screen rule.** With `--headed`, `--ui` or `--debug`, the config measures the screen and opens every browser full screen; headless runs keep the default 1280 × 720 viewport.
- **Evidence on failure.** Screenshot and video are kept on failure, and a trace is recorded on the first retry.

## Team

| Role | Name |
| --- | --- |
| Tester | Jannatul Miskat Chowdhury (ID: 2405207) |
| Business Analyst | Mridha Md. Nafis Fuad |
| Developer | IIT-DU |
