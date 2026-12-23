import { defineConfig, devices, type PlaywrightTestOptions, type PlaywrightWorkerOptions } from '@playwright/test';
import { execSync } from 'child_process';

/**
 * Headed mode rule — headed-এ চালালে আগে screen size মেপে নেওয়া হয়,
 * তারপর browser window পুরো screen জুড়ে খোলে (viewport = screen size)।
 * Headless run-এ কিছুই বদলায় না — device-এর default viewport থাকে।
 *
 * Worker process-গুলো config আবার load করে কিন্তু CLI flag পায় না,
 * তাই main process headed কিনা আর screen size env-এ রেখে দেয় —
 * worker সেটা inherit করে।
 */
const HEADED_FLAGS = ['--headed', '--ui', '--debug'];
if (HEADED_FLAGS.some((f) => process.argv.includes(f))) process.env.PW_HEADED = '1';
const IS_HEADED = process.env.PW_HEADED === '1' || process.env.HEADED === '1';

function detectScreenSize(): { width: number; height: number } {
  const fallback = { width: 1920, height: 1080 };
  const run = (cmd: string) => execSync(cmd, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  try {
    if (process.platform === 'darwin') {
      // Logical (point) size, যেমন Retina 2560x1664 → 1470x956
      const [, , w, h] = run(`osascript -e 'tell application "Finder" to get bounds of window of desktop'`)
        .split(',')
        .map((n) => parseInt(n.trim(), 10));
      if (w && h) return { width: w, height: h };
    } else if (process.platform === 'win32') {
      const out = run(
        'powershell -NoProfile -Command "Add-Type -AssemblyName System.Windows.Forms; $b=[System.Windows.Forms.Screen]::PrimaryScreen.Bounds; \"$($b.Width)x$($b.Height)\""',
      );
      const m = out.match(/(\d+)x(\d+)/);
      if (m) return { width: +m[1], height: +m[2] };
    } else {
      const m = run('xdpyinfo').match(/dimensions:\s+(\d+)x(\d+)/);
      if (m) return { width: +m[1], height: +m[2] };
    }
  } catch {
    /* screen মাপা না গেলে fallback */
  }
  return fallback;
}

if (IS_HEADED && !process.env.PW_SCREEN) {
  const { width, height } = detectScreenSize();
  process.env.PW_SCREEN = `${width}x${height}`;
}
const SCREEN = (() => {
  const [width, height] = (process.env.PW_SCREEN ?? '1920x1080').split('x').map(Number);
  return { width, height };
})();

/** Headed হলে browser অনুযায়ী full-screen setting, নইলে কিছু না। */
function fullScreen(browser: 'chromium' | 'firefox' | 'webkit'): Partial<PlaywrightTestOptions & PlaywrightWorkerOptions> {
  if (!IS_HEADED) return {};
  const { width, height } = SCREEN;
  const args =
    browser === 'chromium'
      ? ['--start-maximized', '--window-position=0,0', `--window-size=${width},${height}`]
      : browser === 'firefox'
        ? ['-width', String(width), '-height', String(height)]
        : []; // WebKit-এ window flag নেই — viewport দিয়েই পুরো screen
  return { viewport: { width, height }, screen: { width, height }, launchOptions: { args } };
}

/**
 * Read environment variables from file.
 * https://github.com/motdotla/dotenv
 */
// import dotenv from 'dotenv';
// import path from 'path';
// dotenv.config({ path: path.resolve(__dirname, '.env') });

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  testDir: './TEST-CASES',
  /* Run tests in files in parallel */
  fullyParallel: true,
  /* প্রতিটি test-এর নিজের timeout — glitch user ধীরে load হয়, তাই একটু বেশি */
  timeout: 60_000,
  expect: { timeout: 10_000 },
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry on CI only */
  retries: process.env.CI ? 2 : 0,
  /* Opt out of parallel tests on CI. */
  workers: process.env.CI ? 1 : undefined,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: [
    /* Playwright-এর নিজের HTML report — TEST-REPORT ফোল্ডারে যায় */
    ['html', { outputFolder: 'TEST-REPORT/playwright-report', open: 'never' }],
    /* JSON result — custom test report (TR-*.html) বানাতে ব্যবহার হয় */
    ['json', { outputFile: 'TEST-REPORT/test-results.json' }],
    ['list'],
  ],
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Base URL to use in actions like `await page.goto('/')`. */
    baseURL: 'https://www.saucedemo.com/',

    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: 'on-first-retry',

    /* Capture screenshots and video for failed tests. */
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  /* Configure projects for major browsers */
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], ...fullScreen('chromium') },
    },

    /*
     * Project decision (2026-12-23): test automation runs on Chrome (Chromium) only.
     * Firefox আর WebKit আপাতত বন্ধ — আবার লাগলে নিচের block uncomment করুন।
     */
    // {
    //   name: 'firefox',
    //   use: { ...devices['Desktop Firefox'], ...fullScreen('firefox') },
    // },
    //
    // {
    //   name: 'webkit',
    //   use: { ...devices['Desktop Safari'], ...fullScreen('webkit') },
    // },

    /* Test against mobile viewports. */
    // {
    //   name: 'Mobile Chrome',
    //   use: { ...devices['Pixel 5'] },
    // },
    // {
    //   name: 'Mobile Safari',
    //   use: { ...devices['iPhone 12'] },
    // },

    /* Test against branded browsers. */
    // {
    //   name: 'Microsoft Edge',
    //   use: { ...devices['Desktop Edge'], channel: 'msedge' },
    // },
    // {
    //   name: 'Google Chrome',
    //   use: { ...devices['Desktop Chrome'], channel: 'chrome' },
    // },
  ],

  /* Run your local dev server before starting the tests */
  // webServer: {
  //   command: 'npm run start',
  //   url: 'http://localhost:3000',
  //   reuseExistingServer: !process.env.CI,
  // },
});
