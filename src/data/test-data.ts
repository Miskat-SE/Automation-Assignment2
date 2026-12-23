/**
 * test-data.ts — সব test data এক জায়গায়।
 * Spec file-এ কোনো credential বা product name hardcode করা হয়নি,
 * যাতে data বদলালে শুধু এই file-টা edit করলেই হয়।
 */

/** SauceDemo-এর published user account গুলো — সবার password একই। */
export const PASSWORD = 'secret_sauce';

export const USERS = {
  /** Happy path-এর main user */
  standard: { username: 'standard_user', password: PASSWORD },
  /** Login block করা user — negative test */
  lockedOut: { username: 'locked_out_user', password: PASSWORD },
  /** UI bug ওয়ালা user — defect খুঁজতে ব্যবহার হয় */
  problem: { username: 'problem_user', password: PASSWORD },
  /** ধীরে load হয় — performance boundary test */
  glitch: { username: 'performance_glitch_user', password: PASSWORD },
  /** Login page-এ ঘোষিত ৫ম account — functional error ওয়ালা user */
  error: { username: 'error_user', password: PASSWORD },
  /** Login page-এ ঘোষিত ৬ষ্ঠ account — visual/UI mismatch ওয়ালা user */
  visual: { username: 'visual_user', password: PASSWORD },
  /** ভুল credential — negative test */
  invalid: { username: 'invalid_user', password: 'invalid_password' },
} as const;

/**
 * Login page নিজেই যে ৬টি username ঘোষণা করে, হুবহু সেই তালিকা।
 * প্রতিটি user-ই suite-এ cover করা আছে — একটাও বাদ নেই।
 */
export const ACCEPTED_USERNAMES = [
  'standard_user',
  'locked_out_user',
  'problem_user',
  'performance_glitch_user',
  'error_user',
  'visual_user',
] as const;

/** Inventory page-এর ৬টা product — নাম আর price fixed. */
export const PRODUCTS = {
  backpack: { name: 'Sauce Labs Backpack', price: 29.99 },
  bikeLight: { name: 'Sauce Labs Bike Light', price: 9.99 },
  boltTshirt: { name: 'Sauce Labs Bolt T-Shirt', price: 15.99 },
  fleeceJacket: { name: 'Sauce Labs Fleece Jacket', price: 49.99 },
  onesie: { name: 'Sauce Labs Onesie', price: 7.99 },
  redTshirt: { name: 'Test.allTheThings() T-Shirt (Red)', price: 15.99 },
} as const;

/** সব product-এর list — count আর sorting test-এ লাগে। */
export const ALL_PRODUCT_NAMES = Object.values(PRODUCTS).map((p) => p.name);

/** Product মোট কতটি — count assertion-এর expected value. */
export const TOTAL_PRODUCTS = ALL_PRODUCT_NAMES.length;

/** SauceDemo-এর tax rate ৮% — checkout overview-এর maths verify করতে লাগে। */
export const TAX_RATE = 0.08;

/** Checkout form-এর valid data. */
export const CHECKOUT = {
  firstName: 'Jannatul',
  lastName: 'Miskat',
  postalCode: '1207',
} as const;

/**
 * Boundary value data — field-এর min, max আর তার বাইরের value.
 * SauceDemo-এ কোনো max length নেই, তাই দীর্ঘ string দিয়েও
 * form accept করে কিনা সেটাই boundary check.
 */
export const BOUNDARY = {
  /** ১ character — minimum valid input */
  singleChar: 'A',
  /** ১টি digit — সবচেয়ে ছোট postal code */
  singleDigitPostal: '1',
  /** ২৫৬ character — অস্বাভাবিক বড় input */
  longString: 'A'.repeat(256),
  /** শুধু space — দেখতে filled, আসলে খালি */
  whitespace: '   ',
  /** Special character — input sanitisation check */
  specialChars: "!@#$%^&*()_+-=[]{}|;':\",./<>?",
  /** SQL injection-এর মতো string — security oriented negative test */
  sqlLike: "' OR '1'='1",
  /** Script tag — XSS oriented negative test */
  scriptTag: '<script>alert(1)</script>',
} as const;

/**
 * Footer-এর social link গুলোর expected target।
 * Twitter এখন X হয়ে গেছে, তাই class-ও social_x আর URL x.com —
 * পুরোনো twitter.com ধরে রাখলে test fail করত।
 */
export const SOCIAL_LINKS = {
  x: 'https://x.com/saucelabs',
  facebook: 'https://www.facebook.com/saucelabs',
  linkedin: 'https://www.linkedin.com/company/sauce-labs/',
} as const;

/** Burger menu-র main option গুলো — Dynamic Catalog সহ মোট ৫টি. */
export const MENU_ITEMS = ['All Items', 'Dynamic Catalog', 'About', 'Logout', 'Reset App State'] as const;

/** Dynamic Catalog submenu-র তিনটি option. */
export const DYNAMIC_CATALOG_ITEMS = ['Lazy Load', 'Spinner', 'Slider'] as const;

/**
 * Dynamic Catalog-এর তিনটি page — slug আর title।
 * প্রতিটি আলাদা URL, আর DOM-ও inventory page থেকে আলাদা।
 */
export const DYNAMIC_CATALOG_PAGES = {
  lazyLoad: { slug: 'lazy-load', title: 'Dynamic Catalog - Lazy Load' },
  spinner: { slug: 'spinner', title: 'Dynamic Catalog - Spinner' },
  slider: { slug: 'slider', title: 'Dynamic Catalog - Slider' },
} as const;

/** Login ছাড়া সরাসরি ঢোকা যায় কিনা — protected route গুলোর list. */
export const PROTECTED_ROUTES = [
  '/inventory.html',
  '/cart.html',
  '/checkout-step-one.html',
  '/checkout-step-two.html',
  '/checkout-complete.html',
  '/inventory-item.html?id=4',
] as const;

/** Checkout overview-এর static payment আর shipping তথ্য. */
export const ORDER_INFO = {
  payment: 'SauceCard #31337',
  shipping: 'Free Pony Express Delivery!',
} as const;

/** Session cookie — SauceDemo login হলে এই cookie-তে username রাখে. */
export const SESSION_COOKIE = 'session-username';

/**
 * Performance limit (millisecond) — non-functional test-এর pass/fail সীমা।
 * Public internet site, তাই সীমাগুলো মাপা সময়ের চেয়ে অনেক উদার রাখা হয়েছে
 * (standard login মাপা গেছে ~৮০ms, glitch login ~৫.১s)।
 */
export const PERF_LIMITS = {
  /** Login page-এর DOMContentLoaded */
  pageLoad: 3_000,
  /** Login click থেকে Products page পর্যন্ত — সাধারণ user-এর জন্য */
  login: 3_000,
  /** Order flow-এর প্রতিটি page বদল */
  navigation: 3_000,
  /** performance_glitch_user-এর জন্য সহনীয় সর্বোচ্চ login সময় */
  glitchLoginMax: 10_000,
} as const;

/** Responsive test-এর viewport — boundary (min), mobile, desktop. */
export const VIEWPORTS = {
  smallestPhone: { width: 320, height: 568 },
  mobile: { width: 375, height: 667 },
  desktop: { width: 1280, height: 720 },
} as const;
