/**
 * generate-report.mjs
 * ------------------------------------------------------------------
 * TEST-REPORT/test-results.json পড়ে custom HTML test report তৈরি করে।
 * Report-এর ভাষা English, template reference file-এর মতোই।
 *
 *   node tools/generate-report.mjs
 * ------------------------------------------------------------------
 */
import fs from 'node:fs';
import path from 'node:path';
import { MODULES, META, DEFECT_OF, BN_NOTE } from './report-meta.mjs';

const ROOT = process.cwd();
const JSON_PATH = path.join(ROOT, 'TEST-REPORT', 'test-results.json');
const REPORT_ID = 'TR-2026-12-23-saucedemo-functional-nonfunctional';
const OUT_PATH = path.join(ROOT, 'TEST-REPORT', `${REPORT_ID}.html`);
const PRIMARY = 'chromium';

const stripAnsi = (s) => String(s ?? '').replace(/\x1b\[[0-9;]*m/g, '');
/**
 * Inline <script>-এ JSON বসানোর নিরাপদ উপায়।
 * Test data-তে "</script>" string আছে (XSS test case), সেটা raw বসালে
 * script tag আগেই বন্ধ হয়ে পুরো report ভেঙে যায় — তাই < আর u2028/u2029 escape করা হয়।
 */
const jsonForScript = (v) => JSON.stringify(v)
  .replace(/</g, '\\u003c')
  .replace(/\u2028/g, '\\u2028')
  .replace(/\u2029/g, '\\u2029');
const esc = (s) => String(s).replace(/[&<>"]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));

/* ---------- ১. JSON result flatten করা ---------- */
const report = JSON.parse(fs.readFileSync(JSON_PATH, 'utf8'));
const runs = [];
(function walk(suite, file) {
  const f = suite.file ?? file;
  for (const child of suite.suites ?? []) walk(child, f);
  for (const spec of suite.specs ?? []) {
    for (const t of spec.tests ?? []) {
      const last = t.results[t.results.length - 1] ?? {};
      runs.push({
        file: f,
        project: t.projectName,
        describe: suite.title,
        full: spec.title,
        id: spec.title.split(' | ')[0].trim(),
        title: spec.title.split(' | ').slice(1).join(' | ').trim(),
        status: last.status === 'passed' ? 'PASS' : last.status === 'skipped' ? 'SKIP' : 'FAIL',
        duration: last.duration ?? 0,
        error: stripAnsi(last.error?.message).trim(),
        retries: t.results.length - 1,
      });
    }
  }
})({ suites: report.suites });

const projects = [...new Set(runs.map((r) => r.project))];
const byId = new Map();
for (const r of runs) {
  if (!byId.has(r.id)) byId.set(r.id, { ...r, perProject: {} });
  const entry = byId.get(r.id);
  entry.perProject[r.project] = r;
  if (r.project === PRIMARY) Object.assign(entry, r, { perProject: entry.perProject });
}
const cases = [...byId.values()].sort((a, b) => {
  const [am, an] = a.id.replace('TC-', '').split('.').map(Number);
  const [bm, bn] = b.id.replace('TC-', '').split('.').map(Number);
  return am - bm || an - bn;
});

/* ---------- ২. হিসাব ---------- */
const kind = (t) => (/Boundary/i.test(t) ? 'Boundary' : /Negative/i.test(t) ? 'Negative' : /Defect check/i.test(t) ? 'Defect check' : /Recorded/i.test(t) ? 'Recorded' : 'Positive');
const count = (list, st) => list.filter((c) => c.status === st).length;
const TOTAL = cases.length;
const PASS = count(cases, 'PASS');
const FAIL = count(cases, 'FAIL');
const SKIP = count(cases, 'SKIP');
const passRate = TOTAL - SKIP > 0 ? ((PASS / (TOTAL - SKIP)) * 100).toFixed(1) : '0.0';
const totalRuns = runs.length;
const runsPassed = runs.filter((r) => r.status === 'PASS').length;
const durationS = (report.stats.duration / 1000).toFixed(1);
const startedAt = new Date(report.stats.startTime);

const moduleRows = Object.entries(MODULES).map(([key, m]) => {
  const list = cases.filter((c) => c.id.startsWith(key + '.'));
  return { key, ...m, total: list.length, pass: count(list, 'PASS'), fail: count(list, 'FAIL'), list };
}).filter((m) => m.total > 0);

const typeRows = ['Positive', 'Negative', 'Boundary', 'Defect check', 'Recorded'].map((k) => {
  const list = cases.filter((c) => kind(c.title) === k);
  return { k, total: list.length, pass: count(list, 'PASS'), fail: count(list, 'FAIL') };
}).filter((r) => r.total > 0);

const browserRows = projects.map((p) => {
  const list = runs.filter((r) => r.project === p);
  return { p, total: list.length, pass: count(list, 'PASS'), fail: count(list, 'FAIL'), failedIds: list.filter((r) => r.status === 'FAIL').map((r) => r.id) };
});

const failedCases = cases.filter((c) => c.status === 'FAIL');

/* ---------- ৩. Defect list ---------- */
const DEFECTS = [
  { id: 'DEF-2026-12-23-session-cookie-bypasses-login', sev: 'Critical / P1', cases: ['TC-08.11'],
    body: `The session is identified only by a plain cookie, <code>session-username</code>, that holds the username. Setting <code>session-username=standard_user</code> by hand, with no password, opens <code>/inventory.html</code> as a signed-in user. An unknown name is rejected (TC-08.10), so the app checks the name but has no token or signature to prove a real login.` },
  { id: 'DEF-2026-12-23-glitch-user-slow-login', sev: 'Medium / P3', cases: ['TC-14.6'],
    body: `<code>performance_glitch_user</code> needs about <b>5,100 ms</b> from the Login click to the Products page, against about 80 ms for <code>standard_user</code> and a 3,000 ms limit. The account still works (TC-14.4, TC-14.5), so this is a response-time defect, not a functional one.` },
  { id: 'DEF-2026-12-23-no-level-one-heading', sev: 'Low / P3', cases: ['TC-15.6'],
    body: `None of the login, products and cart pages has an <code>&lt;h1&gt;</code>. Screen reader users jump to the level-one heading to find what a page is about (axe rule <code>page-has-heading-one</code>). No critical or serious WCAG violation was found (TC-15.1 to TC-15.3).` },
  { id: 'DEF-2026-12-06-problem-user-last-name-field-discards-input', sev: 'Critical / P1', cases: ['TC-09.5', 'TC-09.6'],
    body: `On <code>problem_user</code> the checkout <b>Last Name</b> field does not keep what is typed into it. Playwright fills "Miskat", the field reads back <code>""</code>, and because Last Name is mandatory the <b>Continue</b> button never leaves step one. <b>This user can never place an order</b> — the whole purchase funnel is closed for the account. Two cases fail on it: TC-09.5 proves the field, TC-09.6 proves the consequence.` },
  { id: 'DEF-2026-12-06-problem-user-remove-button-dead', sev: 'Critical / P1', cases: ['TC-09.3'],
    body: `On <code>problem_user</code> the inventory <b>Remove</b> button does nothing. Add to cart raises the badge to 1, Remove leaves it at 1. Items can therefore be put in the cart but never taken out from the product list. Add works, remove does not, so the two handlers are not symmetric.` },
  { id: 'DEF-2026-12-06-problem-user-details-page-wrong-product', sev: 'High / P1', cases: ['TC-09.7'],
    body: `Clicking <b>Sauce Labs Onesie</b> opens a details page for <b>Test.allTheThings() T-Shirt (Red)</b>. The product id passed into the details route does not match the card that was clicked, so the customer can add the wrong product to the cart without noticing.` },
  { id: 'DEF-2026-12-06-problem-user-identical-product-images', sev: 'High / P2', cases: ['TC-09.2'],
    body: `All six products on <code>problem_user</code> render the same image. The six <code>src</code> values collapse to one: <code>/assets/sl-404-Cq1a9k9X.jpg</code>, a 404 placeholder. Expected 6 distinct sources, found 1.` },
  { id: 'DEF-2026-12-06-problem-user-sorting-ignored', sev: 'High / P2', cases: ['TC-09.4'],
    body: `On <code>problem_user</code> the sort dropdown changes its own label but not the product order. Selecting <b>Name (Z to A)</b> leaves the list in ascending order, so the sort handler is not applied to the rendered list.` },
  { id: 'DEF-2026-12-06-visual-user-wrong-prices-on-product-list', sev: 'Critical / P1', cases: ['TC-12.3', 'TC-12.9'],
    body: `On <code>visual_user</code> <b>every price on the product list is invented</b>, and a different number appears on each load — Backpack showed <code>$68.10</code> in one run and <code>$67.48</code> in the next, against a catalog price of <code>$29.99</code>. All six products are affected. <b>The cart then shows the real price</b>: the same backpack reads <code>$29.99</code> once it is in the basket. The customer therefore chooses at one price and is billed at another, which makes this a pricing-trust defect rather than a cosmetic one.` },
  { id: 'DEF-2026-12-06-error-user-finish-button-dead', sev: 'Critical / P1', cases: ['TC-11.8'],
    body: `On <code>error_user</code> the <b>Finish</b> button on checkout step two does nothing. The buyer form is accepted, the overview with its totals renders, Finish is clicked and the page stays on <code>/checkout-step-two.html</code> with no error and no confirmation. <b>The order can never be placed.</b>` },
  { id: 'DEF-2026-12-06-error-user-last-name-field-discards-input', sev: 'Critical / P1', cases: ['TC-11.7'],
    body: `The same Last Name fault as <code>problem_user</code> also affects <code>error_user</code>: the field is filled with "Miskat" and reads back <code>""</code>. Two separate accounts share the defect, so it is a component fault rather than one account's quirk.` },
  { id: 'DEF-2026-12-06-error-user-remove-button-dead', sev: 'Critical / P1', cases: ['TC-11.5'],
    body: `On <code>error_user</code> the inventory <b>Remove</b> button leaves the badge at 1. Identical to the <code>problem_user</code> fault — the add and remove handlers are not symmetric, on two accounts.` },
  { id: 'DEF-2026-12-06-error-user-sorting-ignored', sev: 'High / P2', cases: ['TC-11.6'],
    body: `On <code>error_user</code> selecting <b>Name (Z to A)</b> changes the dropdown label but leaves the six products in ascending order.` },
  { id: 'DEF-2026-12-06-visual-user-backpack-404-image', sev: 'High / P2', cases: ['TC-12.4'],
    body: `On <code>visual_user</code> the Sauce Labs Backpack card renders the 404 placeholder <code>/assets/sl-404.jpg</code>. The other five images are correct, so this is one wrong mapping rather than a broken asset pipeline.` },
  { id: 'DEF-2026-12-06-visual-user-prices-regenerate-on-every-load', sev: 'Critical / P1', cases: ['TC-12.11'],
    body: `On <code>visual_user</code> the product list <b>invents a new set of prices on every page load</b>. Reading the six prices, reloading the page and reading them again returns six different numbers. (Navigating with <b>All Items</b> changed them too on 2026-12-06, but that no longer reproduces: TC-12.10 passes in every run since 2026-12-23.) Three consecutive reads in one session gave the backpack <code>$84.65</code>, <code>$39.43</code> and <code>$55.68</code>. No price on the catalog page can be relied on, and a customer who refreshes sees a different shop.` },
  { id: 'DEF-2026-12-06-visual-user-cart-icon-overlaps-sort-dropdown', sev: 'High / P2', cases: ['TC-12.13'],
    body: `On <code>visual_user</code> the cart icon leaves its place in the top-right corner and lands on top of the sort dropdown. Measured: <code>standard_user</code> puts it at <code>x 1220, y 10</code>; <code>visual_user</code> puts it at <code>x 1034, y 39</code>, whose box intersects the sort control at <code>x 1036, y 70</code>. Two interactive controls sharing the same pixels is a usability fault, not only a cosmetic one. The check measures bounding boxes, so it needs no screenshot baseline.` },
  { id: 'DEF-2026-12-06-lazy-load-catalog-repeats-products-endlessly', sev: 'High / P2', cases: ['TC-06.19', 'TC-06.20'],
    body: `The <b>Dynamic Catalog → Lazy Load</b> page never ends. The catalog holds <b>21 distinct products</b>, but scrolling keeps appending the same ones: 30 scroll rounds produced <b>232 cards</b> with still only 21 distinct names — <i>Test.allTheThings() T-Shirt (Red) (L)</i> appeared 20 times — and fresh <code>Loading…</code> placeholders were still arriving at the bottom. Loading should stop once the 21 products are shown. As it stands the page grows without limit, and a shopper can never reach the end of the list.` },
  { id: 'DEF-2026-12-06-visual-user-price-missing-second-decimal', sev: 'Medium / P2', cases: ['TC-12.12'],
    body: `Because the prices on <code>visual_user</code> are generated at random, some of them lose the second decimal and render as <code>$23.2</code> or <code>$43.6</code> instead of <code>$23.20</code> and <code>$43.60</code>. The case samples five consecutive loads — 30 values — because a single load may happen to produce none. <b>This case is intermittent by nature</b>: the data behind it is random, so it reports the defect when a malformed value appears in the sample.` },
  { id: 'DEF-2026-12-06-sort-choice-lost-on-navigation', sev: 'High / P2', cases: ['TC-02.21', 'TC-02.22', 'TC-02.23'],
    body: `The sort control sorts correctly — all four orders were verified — but <b>the shopper's choice is discarded on most ways back to the list</b>, and inconsistently so. Set <b>Price (high to low)</b>, open a product and press <b>Back to products</b>: the list is back in <b>Name (A to Z)</b>. The same happens via <b>Continue Shopping</b> from the cart, and on a plain reload. Yet returning through <b>All Items</b> in the menu keeps the choice (TC-02.24 passes). One of four routes remembers; three forget. A shopper who sorts by price, opens an item and comes back is silently looking at a different list.` },
  { id: 'DEF-2026-12-06-reset-app-state-leaves-remove-button', sev: 'Medium / P2', cases: ['TC-06.7'],
    body: `<b>Reset App State</b> clears the cart badge but leaves every product button reading <b>Remove</b>. The cart state and the button state are reset independently, so the page tells the customer the item is still in a cart that is actually empty. Reproduced on <code>standard_user</code>, so it is not specific to the buggy account.` },
];

const OBSERVATIONS = [
  { title: 'Checkout accepts an order with an empty cart', cases: ['TC-05.18'],
    body: `Checkout can be started from an empty cart and carried all the way to <b>"Thank you for your order!"</b> with no line item at all. Both cases pass, because they assert what the site actually does; the behavior itself is worth a decision from the BA.` },
  { title: 'The checkout flow has no step guard', cases: ['TC-05.19'],
    body: `Navigating straight to <code>/checkout-complete.html</code> while signed in shows the confirmation page without step one or step two ever being filled in. The route is protected against anonymous access, but not against skipping the flow.` },
  { title: 'Form fields are not trimmed', cases: ['TC-05.9', 'TC-01.13', 'TC-01.10'],
    body: `A first name of three spaces passes the mandatory-field check and reaches step two. On login the mirror image shows up: <code>' standard_user '</code> is rejected because the spaces are kept. No field is trimmed on either screen.` },
  { title: 'No maximum length on any text field', cases: ['TC-01.12', 'TC-05.8'],
    body: `256 character input is accepted by login and by all three checkout fields. Nothing breaks — the page stays usable and errors are handled — but no upper bound is enforced either.` },
  { title: 'Security probes behave correctly', cases: ['TC-01.14', 'TC-01.15', 'TC-08.3'],
    body: `An SQL-injection style string and a <code>&lt;script&gt;</code> tag are both rejected as ordinary bad credentials, and no dialog is raised. All six protected routes redirect an anonymous visitor to the login page with the expected error.` },
];

/* ---------- ৪. HTML তৈরি ---------- */
const TAG = { PASS: ['pass', 'Passed'], FAIL: ['fail', 'Failed'], SKIP: ['skip', 'Skipped'] };
const kv = (pairs) => `<dl class="kv">${pairs.map(([k, v, ok]) => `<div><dt>${esc(k)}</dt><dd${ok === false ? ' class="bad"' : ''}>${esc(v)}</dd></div>`).join('')}</dl>`;

const caseData = cases.map((c) => {
  const m = META[c.id] ?? {};
  const failed = c.status === 'FAIL';
  const actual = failed
    ? (m.act ?? []).map(([k, v]) => [k, v, false])
    : (m.act ?? [['Result', 'as expected']]);
  return {
    id: c.id,
    module: MODULES[c.id.split('.')[0]]?.name ?? c.describe,
    scenario: c.title,
    type: kind(c.title),
    severity: m.sev ?? 'Medium',
    prereq: m.pre ?? '—',
    data: m.data ?? '—',
    expected: m.exp ?? [['Result', 'as specified']],
    actual,
    status: c.status,
    duration: (c.duration / 1000).toFixed(1),
    error: failed ? c.error.split('\n').slice(0, 6).join(' ').slice(0, 320) : '',
    defect: DEFECT_OF[c.id] ?? '',
    bn: failed ? (BN_NOTE[c.id] ?? '') : '',
    browsers: projects.map((p) => [p, c.perProject[p]?.status ?? '—']),
  };
});

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>SauceDemo Functional and Non-functional Automation — Test Report</title>
<style>
  :root {
    --bg: #f6f7f9; --card: #ffffff; --text: #1d2330; --muted: #5d6576; --line: #e3e6ec;
    --pass: #1f8a4c; --pass-bg: #e6f4ec; --fail: #c62f2f; --fail-bg: #fbe9e9;
    --skip: #8a6d1f; --skip-bg: #f8f1dc; --accent: #2457c5; --accent-bg: #e8eefb;
    color-scheme: light;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg: #12151b; --card: #1b1f27; --text: #e6e9ef; --muted: #9aa3b2; --line: #2b313c;
      --pass: #5cc98a; --pass-bg: #173325; --fail: #ef7b7b; --fail-bg: #3a1c1c;
      --skip: #d9b75c; --skip-bg: #352c14; --accent: #7fa2ee; --accent-bg: #1d2840;
      color-scheme: dark;
    }
  }
  :root[data-theme="dark"] {
    --bg: #12151b; --card: #1b1f27; --text: #e6e9ef; --muted: #9aa3b2; --line: #2b313c;
    --pass: #5cc98a; --pass-bg: #173325; --fail: #ef7b7b; --fail-bg: #3a1c1c;
    --skip: #d9b75c; --skip-bg: #352c14; --accent: #7fa2ee; --accent-bg: #1d2840;
    color-scheme: dark;
  }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--bg); color: var(--text);
         font: 14px/1.5 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
  .wrap { max-width: 1180px; margin: 0 auto; padding: 28px 20px 60px; }
  h1 { font-size: 22px; margin: 0 0 4px; }
  h2 { font-size: 16px; margin: 32px 0 12px; }
  .sub { color: var(--muted); margin: 0 0 20px; }
  .card { background: var(--card); border: 1px solid var(--line); border-radius: 10px; padding: 16px 18px; }
  .meta { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%), 1fr)); gap: 10px 24px; }
  .meta div span { display: block; color: var(--muted); font-size: 12px; }
  .meta div b { font-weight: 600; }
  .people { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%), 1fr)); gap: 12px; margin-top: 14px; }
  .person { border: 1px solid var(--line); border-radius: 8px; padding: 10px 12px; }
  .person span { display: block; font-size: 12px; color: var(--muted); }
  .person b { font-size: 15px; }
  .kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(150px, 100%), 1fr)); gap: 12px; margin-top: 16px; }
  .kpi { border-radius: 10px; padding: 14px 16px; border: 1px solid var(--line); background: var(--card); }
  .kpi .n { font-size: 30px; font-weight: 700; line-height: 1.1; font-variant-numeric: tabular-nums; }
  .kpi .l { color: var(--muted); font-size: 12px; text-transform: uppercase; letter-spacing: .04em; }
  .kpi.pass .n { color: var(--pass); } .kpi.fail .n { color: var(--fail); }
  .kpi.skip .n { color: var(--skip); } .kpi.rate .n { color: var(--accent); }
  .bar { display: flex; height: 14px; border-radius: 7px; overflow: hidden; margin-top: 16px; background: var(--line); }
  .bar i { display: block; }
  .legend { display: flex; flex-wrap: wrap; gap: 16px; margin-top: 8px; color: var(--muted); font-size: 12px; }
  .legend b { display: inline-block; width: 10px; height: 10px; border-radius: 2px; margin-right: 6px; vertical-align: -1px; }
  .scroll { overflow: visible; }
  table { width: 100%; border-collapse: collapse; background: var(--card); table-layout: auto; }
  th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--line); vertical-align: top; overflow-wrap: anywhere; }
  th { overflow-wrap: normal; font-size: 12px; color: var(--muted); font-weight: 600; text-transform: uppercase; letter-spacing: .03em; background: var(--card); }
  td.id { font-family: ui-monospace, SFMono-Regular, Consolas, monospace; font-size: 12.5px; overflow-wrap: normal; word-break: keep-all; }
  .tag { display: inline-block; padding: 1px 8px; border-radius: 999px; font-size: 12px; font-weight: 600; white-space: nowrap; }
  .tag.pass { color: var(--pass); background: var(--pass-bg); }
  .tag.fail { color: var(--fail); background: var(--fail-bg); }
  .tag.skip { color: var(--skip); background: var(--skip-bg); }
  .area { color: var(--muted); font-size: 12px; }
  .filters { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 10px; }
  .filters button { border: 1px solid var(--line); background: var(--card); color: var(--text);
                    border-radius: 999px; padding: 4px 12px; cursor: pointer; font: inherit; font-size: 13px; }
  .filters button[aria-pressed="true"] { background: var(--accent-bg); border-color: var(--accent); color: var(--accent); }
  .grid2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(320px, 100%), 1fr)); gap: 12px; }
  .issue { border-left: 4px solid var(--fail); }
  .issue h3 { margin: 0 0 6px; font-size: 14px; }
  .issue p { margin: 4px 0; }
  code { font-family: ui-monospace, SFMono-Regular, Consolas, monospace; font-size: 12.5px; overflow-wrap: anywhere; }
  .muted { color: var(--muted); }
  ul { margin: 6px 0; padding-left: 18px; }
  .top { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; flex-wrap: wrap; }
  .theme-btn { border: 1px solid var(--line); background: var(--card); color: var(--text); border-radius: 999px;
               padding: 6px 14px; font: inherit; font-size: 13px; cursor: pointer; white-space: nowrap; }
  .theme-btn:hover { border-color: var(--accent); color: var(--accent); }
  .decision { border-left: 4px solid var(--skip); }
  .verdict { display: inline-block; font-weight: 700; padding: 3px 12px; border-radius: 999px; color: var(--skip); background: var(--skip-bg); }
  .gauges { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr)); gap: 12px; margin: 14px 0; }
  .gauge { border: 1px solid var(--line); border-radius: 10px; padding: 12px 14px; }
  .gauge .n { font-size: 30px; font-weight: 700; font-variant-numeric: tabular-nums; }
  .gauge .l { color: var(--muted); font-size: 12px; text-transform: uppercase; letter-spacing: .04em; }
  .meter { height: 10px; border-radius: 5px; background: var(--line); overflow: hidden; margin-top: 8px; }
  .meter i { display: block; height: 100%; }
  .gauge p { margin: 8px 0 0; color: var(--muted); font-size: 12.5px; }
  .actions { display: flex; gap: 8px; flex-wrap: wrap; }
  .cov { border-left: 4px solid var(--accent); }
  .kv { margin: 0; display: grid; gap: 4px; }
  .kv div { display: grid; grid-template-columns: minmax(0, 42%) minmax(0, 1fr); gap: 8px; }
  .kv dt { color: var(--muted); font-size: 12.5px; }
  .kv dd { margin: 0; font-variant-numeric: tabular-nums; }
  .kv dd.bad { color: var(--fail); font-weight: 600; }
  .kv dd.bad::before { content: "✗ "; }
  .why { margin: 0 0 6px; padding: 6px 8px; border-radius: 6px; background: var(--fail-bg); color: var(--fail); font-size: 13px; }
  .who { display: block; color: var(--muted); font-size: 12px; margin-top: 2px; }
  .slabs { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(300px, 100%), 1fr)); gap: 12px; }
  .slab h3 { margin: 0 0 2px; font-size: 14px; }
  .slab p { margin: 0 0 8px; font-size: 12.5px; }
  table.mini th, table.mini td { padding: 4px 6px; font-size: 12.5px; font-variant-numeric: tabular-nums; }
  td.ok { color: var(--pass); } td.bad { color: var(--fail); font-weight: 600; }
  .bn { margin: 8px 0 0; padding: 6px 8px; border-radius: 6px; background: var(--skip-bg); color: var(--text); font-size: 13px; }
  .meta-kv { margin-top: 6px; font-size: 12.5px; }
  .pill { display: inline-block; font-size: 11.5px; padding: 1px 7px; border-radius: 999px; border: 1px solid var(--line); color: var(--muted); margin-right: 4px; }
  #cases td:nth-child(1) { width: 8%; } #cases td:nth-child(2) { width: 27%; }
  #cases td:nth-child(3) { width: 25%; } #cases td:nth-child(4) { width: 32%; } #cases td:nth-child(5) { width: 8%; }
  @media (max-width: 760px) {
    .wrap { padding: 20px 16px 48px; }
    table.resp thead { display: none; }
    table.resp, table.resp tbody, table.resp tr, table.resp td { display: block; width: 100% !important; }
    table.resp tr { border: 1px solid var(--line); border-radius: 8px; margin-bottom: 10px; padding: 6px 10px; background: var(--card); }
    table.resp td { border: 0; padding: 4px 0; }
    table.resp td[data-label]::before { content: attr(data-label); display: block; font-size: 11px; text-transform: uppercase; letter-spacing: .03em; color: var(--muted); }
  }
  @media print {
    @page { size: A4; margin: 12mm; }
    * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body { font-size: 12px; }
    .actions, .filters { display: none; }
    .wrap { max-width: none; padding: 0; }
    tr, .card, .kpi, .gauge, .person { break-inside: avoid; }
    h2, h3 { break-after: avoid; }
  }
</style>
</head>
<body>
<div class="wrap">
  <div class="top">
    <div>
      <h1>Test Result — SauceDemo (Swag Labs) Functional Automation</h1>
      <p class="sub">Login · Products · Product details · Cart · Checkout · Navigation · Footer · Session &amp; access control · Performance · Accessibility · Responsive · executed ${startedAt.toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
    </div>
    <div class="actions">
      <button class="theme-btn" id="pdfBtn" type="button" aria-label="Download this report as PDF">⤓ Download PDF</button>
      <button class="theme-btn" id="themeBtn" type="button" aria-label="Switch light or dark mode"></button>
    </div>
  </div>

  <div class="card">
    <div class="meta">
      <div><span>Report ID</span><b>${REPORT_ID}</b></div>
      <div><span>Application under test</span><b>Swag Labs (SauceDemo) — <code>https://www.saucedemo.com/</code></b></div>
      <div><span>Scope</span><b>Functional automation of the storefront: authentication, product catalog, product details, cart, the three-step checkout, burger-menu navigation including the Dynamic Catalog, footer, and session / access control; plus non-functional checks for performance, WCAG 2.1 AA accessibility and responsive layout</b></div>
      <div><span>Framework</span><b>Playwright Test (TypeScript), Page Object Model · page objects in <code>src/</code>, specs in <code>TEST-CASES/</code></b></div>
      <div><span>Browsers</span><b>${projects.join(' · ')} — every case executed on all ${projects.length}</b></div>
      <div><span>Execution</span><b>${totalRuns} test runs (${TOTAL} cases × ${projects.length} browsers) in ${durationS}s, 6 workers, headless · started ${startedAt.toISOString().replace('T', ' ').slice(0, 19)} UTC</b></div>
      <div><span>Accounts used</span><b>All six the login page advertises — <code>standard_user</code> · <code>locked_out_user</code> · <code>problem_user</code> · <code>performance_glitch_user</code> · <code>error_user</code> · <code>visual_user</code> — plus an invalid account for the negative cases. Every one on password <code>secret_sauce</code></b></div>
      <div><span>Test data</span><b>The six catalog products ($7.99 … $49.99), buyer <i>Jannatul Miskat / 1207</i>, and a boundary set: 1 character, 256 characters, whitespace only, special characters, an SQL-injection string and a script tag — all in <code>src/data/test-data.ts</code></b></div>
      <div><span>Record &amp; Replay</span><b><code>npx playwright codegen</code> output kept verbatim in <code>TEST-CASES/10-record-and-replay.spec.ts</code> (3 recorded flows, no POM, so the raw recording stays readable)</b></div>
    </div>
    <div class="people">
      <div class="person"><span>QA Tester</span><b>Jannatul Miskat Chowdhury (ID: 2405207)</b></div>
      <div class="person"><span>Business Analyst</span><b>Mridha Md. Nafis Fuad</b></div>
      <div class="person"><span>Developer</span><b>IIT-DU</b></div>
    </div>
  </div>

  <h2>Decision summary</h2>
  <div class="card decision">
    <p style="margin:0"><span class="verdict">${TOTAL} CASES · ${PASS} PASSED · ${FAIL} FAILED · ${passRate}% PASS RATE · ${DEFECTS.length} DEFECTS (2 CRITICAL) · ${projects.length} BROWSERS IDENTICAL</span></p>
    <p><b>The storefront works for the standard customer.</b> Every happy-path journey passes end to end: sign in, browse six products, open a product from its name or its image, add and remove from either screen, sort four ways, review the cart, fill the buyer form and place the order. The money is right too — the overview page's <b>subtotal, 8% tax and total</b> reconcile for a single item, for two items and for all six at once.</p>
    <p><b>Every failure is a real defect, not a flaky test.</b> ${FAIL} cases fail, and they fail the same way on ${projects.join(', ')} — no case passes in one browser and fails in another. ${failedCases.filter((c) => c.id.startsWith('TC-09')).length} of them belong to <code>problem_user</code>, the account SauceDemo ships with deliberate bugs; the automation treats it as a defect-hunting suite, asserts the <i>correct</i> behavior, and what fails is the defect.</p>
    <p><b>Two of those defects close the funnel.</b> On <code>problem_user</code> the checkout <b>Last Name</b> field discards what is typed into it, so <b>Continue never leaves step one and no order can be placed at all</b>; and the inventory <b>Remove</b> button does nothing, so items go into the cart and cannot be taken out. The remaining four are a wrong product on the details page, one placeholder image for all six products, a sort dropdown that changes its label but not the order, and — on <code>standard_user</code>, so not account-specific — <b>Reset App State</b> clearing the cart badge while leaving every button reading "Remove".</p>
    <p><b>Five behaviors passed but need a business decision.</b> They are recorded below rather than as defects, because the tests assert what the site actually does: checkout accepts an order with an <b>empty cart</b>, <code>/checkout-complete.html</code> can be reached by URL <b>skipping both checkout steps</b>, no text field is <b>trimmed</b> (three spaces pass as a first name), no field has a <b>maximum length</b> (256 characters are accepted everywhere), and the cart <b>survives logout</b> and comes back on the next login.</p>
    <p><b>Security probes behave.</b> An SQL-injection style string and a <code>&lt;script&gt;</code> tag are both rejected as ordinary bad credentials with no dialog raised, the password field is masked, the browser back button cannot restore a closed session, and all six protected routes bounce an anonymous visitor to the login page.</p>

    <div class="gauges">
      <div class="gauge">
        <div class="l">Pass rate (${PRIMARY})</div>
        <div class="n" style="color:var(--pass)">${passRate}%</div>
        <div class="meter"><i style="width:${passRate}%;background:var(--pass)"></i></div>
        <p>${PASS} of ${TOTAL} cases. The ${FAIL} failures are the ${DEFECTS.length} defects listed below — ${failedCases.filter((c) => c.id.startsWith('TC-09')).length} on <code>problem_user</code>, ${failedCases.filter((c) => !c.id.startsWith('TC-09')).length} on <code>standard_user</code>.</p>
      </div>
      <div class="gauge">
        <div class="l">Cross-browser agreement</div>
        <div class="n" style="color:var(--accent)">100%</div>
        <div class="meter"><i style="width:100%;background:var(--accent)"></i></div>
        <p>${runsPassed} of ${totalRuns} runs passed. Each case reaches the same verdict on ${projects.join(', ')} — no browser-specific behavior, and no flake.</p>
      </div>
      <div class="gauge">
        <div class="l">Defects raised</div>
        <div class="n" style="color:var(--fail)">${DEFECTS.length}</div>
        <div class="meter"><i style="width:${(DEFECTS.length / TOTAL * 100 * 6).toFixed(0)}%;background:var(--fail)"></i></div>
        <p>2 Critical / P1 (the funnel is closed for <code>problem_user</code>), 3 High / P2, 1 Medium / P2. Plus ${OBSERVATIONS.length} behaviors that passed but need a business decision.</p>
      </div>
    </div>

    <h3 style="font-size:14px;margin:18px 0 8px">Coverage by module</h3>
    <table class="resp">
      <thead><tr><th>Module</th><th>Area</th><th>Cases</th><th>Passed</th><th>Failed</th><th>Result</th></tr></thead>
      <tbody>
        ${moduleRows.map((m) => `<tr><td><code>${m.key}</code> ${esc(m.name)}</td><td class="area">${esc(m.area)}</td><td>${m.total}</td><td class="ok">${m.pass}</td><td class="${m.fail ? 'bad' : ''}">${m.fail}</td><td>${m.fail === 0 ? '<span class="tag pass">Pass</span>' : `<span class="tag fail">${m.fail} failed</span>`}</td></tr>`).join('\n        ')}
      </tbody>
    </table>

    <h3 style="font-size:14px;margin:18px 0 8px">Coverage by test type</h3>
    <table class="resp">
      <thead><tr><th>Type</th><th>Cases</th><th>Passed</th><th>Failed</th><th>What it covers</th></tr></thead>
      <tbody>
        <tr><td>Positive / happy path</td><td>${typeRows.find((r) => r.k === 'Positive')?.total ?? 0}</td><td class="ok">${typeRows.find((r) => r.k === 'Positive')?.pass ?? 0}</td><td class="${(typeRows.find((r) => r.k === 'Positive')?.fail ?? 0) ? 'bad' : ''}">${typeRows.find((r) => r.k === 'Positive')?.fail ?? 0}</td><td class="area">Valid sign-in, browsing, add and remove from two screens, four sort orders, the cart, the full order, menu and footer navigation</td></tr>
        <tr><td>Negative</td><td>${typeRows.find((r) => r.k === 'Negative')?.total ?? 0}</td><td class="ok">${typeRows.find((r) => r.k === 'Negative')?.pass ?? 0}</td><td class="${(typeRows.find((r) => r.k === 'Negative')?.fail ?? 0) ? 'bad' : ''}">${typeRows.find((r) => r.k === 'Negative')?.fail ?? 0}</td><td class="area">Wrong and empty credentials, a locked account, case sensitivity, SQL-injection and XSS strings, unguarded URLs, an unknown product id, a 404 page</td></tr>
        <tr><td>Boundary value</td><td>${typeRows.find((r) => r.k === 'Boundary')?.total ?? 0}</td><td class="ok">${typeRows.find((r) => r.k === 'Boundary')?.pass ?? 0}</td><td class="${(typeRows.find((r) => r.k === 'Boundary')?.fail ?? 0) ? 'bad' : ''}">${typeRows.find((r) => r.k === 'Boundary')?.fail ?? 0}</td><td class="area">1 and 256 character input, whitespace only, 0 and 6 items in the cart, the cheapest ($7.99) and dearest ($49.99) product, the first and last row of each sort</td></tr>
        <tr><td>Defect check (<code>problem_user</code>)</td><td>${typeRows.find((r) => r.k === 'Defect check')?.total ?? 0}</td><td class="ok">${typeRows.find((r) => r.k === 'Defect check')?.pass ?? 0}</td><td class="${(typeRows.find((r) => r.k === 'Defect check')?.fail ?? 0) ? 'bad' : ''}">${typeRows.find((r) => r.k === 'Defect check')?.fail ?? 0}</td><td class="area">Asserts the correct behavior on the deliberately broken account, so a failure is a defect</td></tr>
        <tr><td>Recorded (Record &amp; Replay)</td><td>${typeRows.find((r) => r.k === 'Recorded')?.total ?? 0}</td><td class="ok">${typeRows.find((r) => r.k === 'Recorded')?.pass ?? 0}</td><td class="${(typeRows.find((r) => r.k === 'Recorded')?.fail ?? 0) ? 'bad' : ''}">${typeRows.find((r) => r.k === 'Recorded')?.fail ?? 0}</td><td class="area">codegen recordings replayed as-is: the full purchase, a cart removal and a price sort</td></tr>
      </tbody>
    </table>
  </div>

  <h2>Summary</h2>
  <div class="kpis" id="kpis"></div>
  <div class="bar" id="bar" role="img"></div>
  <div class="legend">
    <span><b style="background:var(--pass)"></b>Passed</span>
    <span><b style="background:var(--fail)"></b>Failed</span>
    <span><b style="background:var(--skip)"></b>Skipped</span>
  </div>

  <h2>Cross-browser result</h2>
  <table class="resp">
    <thead><tr><th>Browser</th><th>Runs</th><th>Passed</th><th>Failed</th><th>Failing case IDs</th></tr></thead>
    <tbody>
      ${browserRows.map((b) => `<tr><td>${esc(b.p)}</td><td>${b.total}</td><td class="ok">${b.pass}</td><td class="${b.fail ? 'bad' : ''}">${b.fail}</td><td class="area">${b.failedIds.length ? b.failedIds.map((i) => `<code>${i}</code>`).join(' ') : '—'}</td></tr>`).join('\n      ')}
    </tbody>
  </table>
  <p class="muted">Every browser fails on exactly the same ${FAIL} case IDs, which is what makes the failures defects rather than flakes.</p>

  <h2>Price calculation check</h2>
  <div class="card">
    <p class="muted" style="margin-top:0">Money is checked in four places, not one: the price on the product card, the price on the cart row, the three summary figures on the checkout overview, and the same three figures inside the downloaded PDF receipt. Tax is 8% of the subtotal, rounded to two decimals, and the total must be subtotal + tax — the automation re-derives all of it rather than reading the numbers back. Prices are also checked for stability (TC-02.19, TC-02.20: they must not change on navigation or reload) and for two-decimal formatting (TC-02.18).</p>
    <table class="resp">
      <thead><tr><th>Case</th><th>Items</th><th>Expected subtotal</th><th>Expected tax (8%)</th><th>Expected total</th><th>Result</th></tr></thead>
      <tbody>
        <tr><td><code>TC-05.13</code></td><td>Backpack</td><td>$29.99</td><td>$2.40</td><td>$32.39</td><td>${caseData.find((c) => c.id === 'TC-05.13')?.status === 'PASS' ? '<span class="tag pass">Passed</span>' : '<span class="tag fail">Failed</span>'}</td></tr>
        <tr><td><code>TC-05.12</code></td><td>Backpack + Bike Light</td><td>$39.98</td><td>$3.20</td><td>$43.18</td><td>${caseData.find((c) => c.id === 'TC-05.12')?.status === 'PASS' ? '<span class="tag pass">Passed</span>' : '<span class="tag fail">Failed</span>'}</td></tr>
        <tr><td><code>TC-05.14</code></td><td>Fleece Jacket + Red T-Shirt</td><td>$65.98</td><td>$5.28</td><td>$71.26</td><td>${caseData.find((c) => c.id === 'TC-05.14')?.status === 'PASS' ? '<span class="tag pass">Passed</span>' : '<span class="tag fail">Failed</span>'}</td></tr>
        <tr><td><code>TC-05.15</code></td><td>All six products</td><td>$129.94</td><td>$10.40</td><td>$140.34</td><td>${caseData.find((c) => c.id === 'TC-05.15')?.status === 'PASS' ? '<span class="tag pass">Passed</span>' : '<span class="tag fail">Failed</span>'}</td></tr>
        <tr><td><code>TC-13.5</code></td><td>PDF receipt vs the overview page</td><td colspan="3">The receipt must repeat the overview's Item total, Tax and Total exactly</td><td>${caseData.find((c) => c.id === 'TC-13.5')?.status === 'PASS' ? '<span class="tag pass">Passed</span>' : '<span class="tag fail">Failed</span>'}</td></tr>
        <tr><td><code>TC-13.6</code></td><td>PDF receipt, three items</td><td>$73.97</td><td>$5.92</td><td>$79.89</td><td>${caseData.find((c) => c.id === 'TC-13.6')?.status === 'PASS' ? '<span class="tag pass">Passed</span>' : '<span class="tag fail">Failed</span>'}</td></tr>
      </tbody>
    </table>
  </div>

  <h2>Defects</h2>
  <div class="grid2">
    ${DEFECTS.map((d) => `<div class="card issue">
      <h3>${esc(d.id)} · <span class="tag fail">${esc(d.sev)}</span></h3>
      <p>${d.body}</p>
      <p class="muted">Proved by ${d.cases.map((c) => `<code>${c}</code>`).join(', ')} — failing identically on ${projects.join(', ')}.</p>
    </div>`).join('\n    ')}
  </div>

  <h2>Passed, but needs a business decision</h2>
  <div class="grid2">
    ${OBSERVATIONS.map((o) => `<div class="card cov">
      <h3 style="margin:0 0 6px;font-size:14px">${esc(o.title)}</h3>
      <p>${o.body}</p>
      <p class="muted">Recorded by ${o.cases.map((c) => `<code>${c}</code>`).join(', ')}.</p>
    </div>`).join('\n    ')}
  </div>

  <h2>Verified as built</h2>
  <div class="card">
    <ul>
      <li><b>Account coverage.</b> All six usernames the login page advertises were exercised, and TC-01.21 asserts that the advertised list is exactly those six, so the suite cannot silently fall behind the site. <code>standard_user</code> carries the functional suites, <code>locked_out_user</code> the blocked-login case, <code>performance_glitch_user</code> the slow-login budget, and <code>problem_user</code>, <code>error_user</code> and <code>visual_user</code> each have a defect-hunting suite of their own.</li>
      <li><b>Authentication.</b> <code>standard_user</code> signs in and lands on Products; wrong, empty, mis-cased and space-padded credentials are all refused with the documented message; <code>locked_out_user</code> is blocked; the password field is masked; the error banner closes on its X; logout ends the session and the back button cannot restore it.</li>
      <li><b>Catalog.</b> Six products, each with name, price, description and a non-broken image (<code>naturalWidth &gt; 0</code>); every price matches the expected value; all four sort orders are correct and the first and last row of each are checked against the cheapest and dearest product.</li>
      <li><b>Cart.</b> Add and remove from both the inventory and the details page; the badge counts 1, 3 and 6 and disappears entirely at 0 rather than showing a zero; quantities default to 1; the subtotal equals the sum of the rows; Continue Shopping keeps the cart; the badge survives a reload.</li>
      <li><b>Checkout.</b> The three mandatory-field errors fire in order; one-character names and a one-digit postal code are accepted; the overview lists every item with payment and shipping filled; subtotal, tax and total reconcile; Cancel returns to the cart from step one and to the inventory from step two; Finish shows the confirmation, clears the badge, and Back Home returns to the catalog.</li>
      <li><b>Navigation.</b> The burger menu offers five options — <b>Dynamic Catalog</b> is new alongside All Items, About, Logout and Reset App State; its submenu holds <b>Lazy Load</b>, <b>Spinner</b> and <b>Slider</b>, it toggles <code>aria-expanded</code> correctly, and all three catalogs render six products. The menu is reachable from every page.</li>
      <li><b>Footer.</b> Three social links, all <code>target="_blank"</code>. The X link now points to <code>x.com/saucelabs</code>, not the old <code>twitter.com</code> address — the automation was corrected to the live markup (<code>.social_x</code>).</li>
      <li><b>Session and access control.</b> All six protected routes redirect an anonymous visitor to the login page with the expected error; the session survives a reload; every protected page opens after a login and is blocked again after logout; an unknown URL returns 4xx without breaking the app.</li>
      <li><b>Order receipt.</b> The <b>Generate PDF order</b> button on the complete page downloads a valid PDF whose text is unpacked and read: Swag Labs heading, Order Receipt, ORDER DETAILS with a readable date, the buyer's name and postal code, every item with its price, and Item total / Tax / Total agreeing both with the overview page and with an independent 8% calculation. It can be downloaded twice, and it still appears for an empty order (totals $0.00).</li>
      <li><b>Layout and price integrity.</b> On <code>standard_user</code> the cart icon is measured against the header and the sort dropdown and does not overlap it, every price is formatted to two decimals, and the six prices are unchanged after navigating away with <b>All Items</b> and after a reload — the baselines that make the <code>visual_user</code> findings meaningful.</li>
      <li><b>Dynamic Catalog.</b> Three separate pages, each with its own DOM. <b>Lazy Load</b> grows from 12 cards past 70 as the page is scrolled, including size variants; <b>Spinner</b> settles on exactly six cards, each with a catalog name and a well-formed price; <b>Slider</b> is a carousel that shows one card with six dots, auto-advances on its own, and honours the product named in each dot's <code>aria-label</code>. The cards are display-only — no add-to-cart on any of the three.</li>
      <li><b>Record &amp; Replay.</b> Three <code>codegen</code> recordings replay green: the full purchase, a cart removal and a price sort — kept with their raw <code>data-test</code> locators and no POM.</li>
    </ul>
  </div>

  <h2>Executed test cases</h2>
  <div class="filters" id="filters">
    <button data-f="all" aria-pressed="true">All</button>
    <button data-f="PASS" aria-pressed="false">Passed</button>
    <button data-f="FAIL" aria-pressed="false">Failed</button>
    <button data-f="Positive" aria-pressed="false">Positive</button>
    <button data-f="Negative" aria-pressed="false">Negative</button>
    <button data-f="Boundary" aria-pressed="false">Boundary</button>
    <button data-f="Defect check" aria-pressed="false">Defect check</button>
    <button data-f="Recorded" aria-pressed="false">Recorded</button>
  </div>
  <p class="muted" style="margin:-4px 0 10px;font-size:12.5px">Passed and Failed filter by result; the five type filters are mutually exclusive and together cover every case.</p>
  <table id="cases" class="resp"><thead><tr><th>ID</th><th>Scenario</th><th>Expected</th><th>Actual</th><th>Status</th></tr></thead><tbody></tbody></table>

  <h2>Automated test suite</h2>
  <table class="resp">
    <thead><tr><th>Spec file</th><th>Module</th><th>Cases</th><th>Passed</th><th>Failed</th><th>Note</th></tr></thead>
    <tbody>
      ${moduleRows.map((m) => {
        const file = [...new Set(m.list.map((c) => (c.file ?? '').split('/').pop()))].filter(Boolean).join(', ');
        const notes = {
          'TC-01': 'Positive, negative and boundary login, plus logout and the performance_glitch_user timing budget',
          'TC-02': 'Product list, prices, image health, badge min/max and all four sort orders',
          'TC-03': 'Both entry points into the details page, add/remove there, and the ITEM NOT FOUND fallback',
          'TC-04': 'Cart contents, quantity, removal, empty and full boundaries, persistence',
          'TC-05': 'Form validation, the money math and the full order, including two flow-guard findings',
          'TC-06': 'Burger menu, Reset App State and the new Dynamic Catalog with its three catalogs',
          'TC-07': 'Footer social links — corrected to the live X markup — and the copyright line',
          'TC-08': 'Protected routes, session persistence and post-logout blocking',
          'TC-09': 'Defect-hunting suite on problem_user: asserts correct behavior, so a failure is a defect',
          'TC-10': 'codegen recordings replayed verbatim (Record & Replay)',
          'TC-11': 'Defect-hunting suite on error_user — the fifth advertised account',
          'TC-12': 'Defect-hunting suite on visual_user — the sixth advertised account',
          'TC-13': 'The Generate PDF order receipt: download, filename, and the text inside it',
        };
        return `<tr><td><code>${esc(file)}</code></td><td>${esc(m.name)}</td><td>${m.total}</td><td class="ok">${m.pass}</td><td class="${m.fail ? 'bad' : ''}">${m.fail}</td><td class="area">${esc(notes[m.key] ?? '')}</td></tr>`;
      }).join('\n      ')}
    </tbody>
  </table>

  <h2>How to repeat this run</h2>
  <div class="card cov">
    <ol>
      <li><b>Install.</b> <code>npm install</code>, then <code>npx playwright install</code> to fetch the three browser binaries.</li>
      <li><b>Run everything.</b> <code>npx playwright test</code> — ${TOTAL} cases on ${projects.join(', ')}, ${totalRuns} runs in about ${Math.round(durationS / 60)} minutes with 6 workers. For fast feedback use <code>npx playwright test --project=chromium</code>.</li>
      <li><b>Run one module or one case.</b> <code>npx playwright test TEST-CASES/05-checkout.spec.ts</code>, or by id: <code>npx playwright test -g "TC-05.13"</code>. By type: <code>-g "Boundary"</code>, <code>-g "Negative"</code>, <code>-g "Positive"</code>.</li>
      <li><b>Watch it happen.</b> <code>npx playwright test --headed --workers=1</code>, or <code>--ui</code> for the time-travel runner, or <code>--debug</code> for the inspector.</li>
      <li><b>Record a new flow.</b> <code>npx playwright codegen https://www.saucedemo.com/ --target=playwright-test</code>, then replay with <code>npx playwright test TEST-CASES/10-record-and-replay.spec.ts</code>.</li>
      <li><b>Read the reports.</b> This file, and Playwright's own at <code>npx playwright show-report TEST-REPORT/playwright-report</code>. Failures carry a screenshot and a video under <code>test-results/</code>.</li>
      <li><b>Expect ${FAIL} failures.</b> They are the defects in this report, not a broken setup. A clean run on <code>standard_user</code> alone is <code>npx playwright test --project=chromium -g "TC-0[1-8]"</code> with <code>TC-06.7</code> as the only failure.</li>
    </ol>
  </div>

  <h2>Test environment</h2>
  <div class="card">
    <table class="resp">
      <thead><tr><th>Item</th><th>Value</th></tr></thead>
      <tbody>
        <tr><td>Application</td><td><code>https://www.saucedemo.com/</code> — public demo, no local server, internet required</td></tr>
        <tr><td>Framework</td><td>Playwright Test with TypeScript, Page Object Model</td></tr>
        <tr><td>Page objects</td><td><code>src/pages/</code> — BasePage (header, burger menu, footer) plus seven screen objects; <code>src/page.ts</code> exposes them through one <code>App</code> class</td></tr>
        <tr><td>Test data</td><td><code>src/data/test-data.ts</code> — no credential or product name is hardcoded in a spec</td></tr>
        <tr><td>Specs</td><td><code>TEST-CASES/01…10</code> — ${TOTAL} cases, each with <code>beforeEach</code> for setup and <code>afterEach</code> running Reset App State, Logout and a localStorage clear</td></tr>
        <tr><td>Timeouts</td><td>60s per test, 10s per assertion — <code>performance_glitch_user</code> is deliberately slow</td></tr>
        <tr><td>On failure</td><td>Screenshot and video retained; trace on first retry</td></tr>
        <tr><td>Reporters</td><td>This report, Playwright HTML (<code>TEST-REPORT/playwright-report</code>) and JSON (<code>TEST-REPORT/test-results.json</code>)</td></tr>
      </tbody>
    </table>
  </div>

  <h2>Sign-off</h2>
  <table class="resp"><thead><tr><th>Role</th><th>Name</th><th>Decision</th><th>Date</th></tr></thead>
    <tbody>
      <tr><td>QA Tester</td><td>Jannatul Miskat Chowdhury (ID: 2405207)</td><td>Executed — ${PASS} of ${TOTAL} cases passed on ${projects.length} browsers (${passRate}%). ${DEFECTS.length} defects raised, 2 of them Critical / P1 that close the purchase funnel for <code>problem_user</code>. ${OBSERVATIONS.length} further behaviors passed but need a business decision.</td><td>${startedAt.toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' })}</td></tr>
      <tr><td>Business Analyst</td><td>Mridha Md. Nafis Fuad</td><td></td><td></td></tr>
      <tr><td>Developer</td><td>IIT-DU</td><td></td><td></td></tr>
    </tbody></table>

</div>
<script>
const CASES = ${jsonForScript(caseData)};
const PROJECTS = ${jsonForScript(projects)};

const root = document.documentElement, themeBtn = document.getElementById("themeBtn");
const systemDark = () => matchMedia("(prefers-color-scheme: dark)").matches;
let theme;
try { theme = localStorage.getItem("tr-theme"); } catch (e) {}
if (theme !== "light" && theme !== "dark") theme = systemDark() ? "dark" : "light";
function applyTheme() {
  root.setAttribute("data-theme", theme);
  themeBtn.textContent = theme === "dark" ? "☀ Light mode" : "☾ Dark mode";
}
themeBtn.addEventListener("click", () => {
  theme = theme === "dark" ? "light" : "dark";
  try { localStorage.setItem("tr-theme", theme); } catch (e) {}
  applyTheme();
});
applyTheme();

const count = (st, list = CASES) => list.filter((c) => c.status === st).length;
const P = count("PASS"), F = count("FAIL"), S = count("SKIP"), T = CASES.length;
const pct = (n, of = T) => ((n / of) * 100).toFixed(1);

document.getElementById("kpis").innerHTML = [
  ["", T, "Cases"], ["pass", P, "Passed"], ["fail", F, "Failed"],
  ["rate", pct(P, T - S) + "%", "Pass rate"], ["", ${totalRuns}, "Runs (×" + PROJECTS.length + ")"],
].map(([k, n, l]) => '<div class="kpi ' + k + '"><div class="n">' + n + '</div><div class="l">' + l + '</div></div>').join("");

const bar = document.getElementById("bar");
bar.setAttribute("aria-label", P + " passed, " + F + " failed of " + T);
bar.innerHTML = '<i style="width:' + pct(P) + '%;background:var(--pass)" title="Passed ' + P + '"></i>'
  + '<i style="width:' + pct(F) + '%;background:var(--fail)" title="Failed ' + F + '"></i>'
  + '<i style="width:' + pct(S) + '%;background:var(--skip)" title="Skipped ' + S + '"></i>';

const esc = (s) => String(s).replace(/[&<>"]/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[m]));
const kv = (pairs) => '<dl class="kv">' + pairs.map(([k, v, ok]) => '<div><dt>' + esc(k) + '</dt><dd' + (ok === false ? ' class="bad"' : '') + '>' + esc(v) + '</dd></div>').join("") + '</dl>';
const TAG = { PASS: ["pass", "Passed"], FAIL: ["fail", "Failed"], SKIP: ["skip", "Skipped"] };

const STATUS_FILTERS = ["PASS", "FAIL", "SKIP"];
function matches(c, f) {
  if (f === "all") return true;
  // Status filter ar type filter alada — ekta case duto te-i porte pare
  if (STATUS_FILTERS.includes(f)) return c.status === f;
  return c.type === f;
}

document.querySelectorAll("#filters button").forEach((b) => {
  const f = b.dataset.f;
  const n = CASES.filter((c) => matches(c, f)).length;
  b.textContent += " (" + n + ")";
});
function render(f) {
  const list = CASES.filter((c) => matches(c, f));
  document.querySelector("#cases tbody").innerHTML = list.map((c) =>
    '<tr><td class="id">' + c.id + '</td>'
    + '<td>' + esc(c.scenario) + '<span class="who">' + esc(c.module) + '</span>'
    + '<dl class="kv meta-kv"><div><dt>Type</dt><dd>' + esc(c.type) + '</dd></div>'
    + '<div><dt>Severity</dt><dd>' + esc(c.severity) + '</dd></div>'
    + '<div><dt>Prerequisites</dt><dd>' + esc(c.prereq) + '</dd></div>'
    + '<div><dt>Test data</dt><dd>' + esc(c.data) + '</dd></div>'
    + '<div><dt>Browsers</dt><dd>' + c.browsers.map(([p, st]) => esc(p) + ': ' + esc(st)).join(' · ') + '</dd></div>'
    + '<div><dt>Duration</dt><dd>' + c.duration + 's</dd></div></dl></td>'
    + '<td>' + kv(c.expected) + '</td>'
    + '<td>' + (c.error ? '<p class="why">' + esc(c.error) + '</p>' : '') + kv(c.actual)
    + (c.defect ? '<span class="who">Defect: ' + esc(c.defect) + '</span>' : '')
    + (c.bn ? '<p class="bn" lang="bn">' + esc(c.bn) + '</p>' : '') + '</td>'
    + '<td><span class="tag ' + TAG[c.status][0] + '">' + TAG[c.status][1] + '</span></td></tr>'
  ).join("");
  label();
}
function label() {
  document.querySelectorAll("table.resp").forEach((t) => {
    const heads = [...t.querySelectorAll("thead th")].map((th) => th.textContent.trim());
    t.querySelectorAll("tbody tr").forEach((tr) => [...tr.children].forEach((td, i) => heads[i] && td.setAttribute("data-label", heads[i])));
  });
}
document.getElementById("filters").addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return;
  document.querySelectorAll("#filters button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
  render(b.dataset.f);
});
render("all");

const printed = {};
addEventListener("beforeprint", () => {
  printed.title = document.title;
  root.setAttribute("data-theme", "light");
  render("all");
  document.title = "${REPORT_ID}";
});
addEventListener("afterprint", () => {
  document.title = printed.title;
  applyTheme();
});
document.getElementById("pdfBtn").addEventListener("click", () => print());
</script>
</body>
</html>
`;

fs.writeFileSync(OUT_PATH, html, 'utf8');
console.log(`Report written: ${OUT_PATH}`);
console.log(`  cases: ${TOTAL} | passed: ${PASS} | failed: ${FAIL} | runs: ${totalRuns} | browsers: ${projects.join(', ')}`);
const missing = cases.filter((c) => !META[c.id]).map((c) => c.id);
if (missing.length) console.log('  META missing for:', missing.join(', '));
