import { test, expect } from '@playwright/test';
import { App, USERS, BOUNDARY, PASSWORD, ACCEPTED_USERNAMES } from '../src';

/**
 * TC-01 | Login module
 * Positive (valid user), Negative (ভুল/খালি credential, locked user)
 * আর Boundary (১ character, ২৫৬ character, শুধু space) — তিন ধরনের test।
 */
test.describe('TC-01 | Login', () => {
  let app: App;

  // beforeEach — প্রতিটি test fresh login page থেকে শুরু হয়,
  // তাই আগের test-এর state পরের test-কে প্রভাবিত করে না।
  test.beforeEach(async ({ page }) => {
    app = new App(page);
    await app.login.goto();
  });

  // afterEach — login হয়ে গেলে logout করে session পরিষ্কার করে রাখা হয়,
  // যাতে পরের test-এ পুরোনো session থেকে না যায়।
  test.afterEach(async ({ page }) => {
    if (page.url().includes('/inventory.html')) {
      await app.inventory.logout();
    }
  });

  // TC-01.1 — Login form-এর সব element দেখা যায় (smoke)
  test('TC-01.1 | Smoke: the login form renders every element', async () => {
    await app.login.expectFormVisible();
    // Demo site-টি accepted username গুলো screen-এই দেখায়
    await expect(app.login.credentialsPanel).toContainText('standard_user');
  });

  // TC-01.2 — Positive: valid credential দিলে Products page খোলে
  test('TC-01.2 | Positive: valid credentials open the Products page', async () => {
    await app.login.login(USERS.standard.username, USERS.standard.password);
    await app.inventory.expectLoaded();
    await app.inventory.expectCommonChromeVisible();
  });

  // TC-01.3 — Negative: ভুল username + ভুল password
  test('TC-01.3 | Negative: wrong username and wrong password are rejected', async () => {
    await app.login.login(USERS.invalid.username, USERS.invalid.password);
    await app.login.expectErrorMessage('Username and password do not match any user in this service');
  });

  // TC-01.4 — Negative: valid username কিন্তু ভুল password
  test('TC-01.4 | Negative: valid username with a wrong password is rejected', async () => {
    await app.login.login(USERS.standard.username, 'wrong_password');
    await app.login.expectErrorMessage('Username and password do not match any user in this service');
  });

  // TC-01.5 — Negative: username খালি
  test('TC-01.5 | Negative: empty username shows the Username is required error', async () => {
    await app.login.login('', PASSWORD);
    await app.login.expectErrorMessage('Username is required');
  });

  // TC-01.6 — Negative: password খালি
  test('TC-01.6 | Negative: empty password shows the Password is required error', async () => {
    await app.login.login(USERS.standard.username, '');
    await app.login.expectErrorMessage('Password is required');
  });

  // TC-01.7 — Negative: দুটো field-ই খালি
  test('TC-01.7 | Negative: both fields empty shows the username error first', async () => {
    await app.login.login('', '');
    // দুটোই খালি হলে প্রথম field-এর error আগে দেখায়
    await app.login.expectErrorMessage('Username is required');
  });

  // TC-01.8 — Negative: locked out user login করতে পারে না
  test('TC-01.8 | Negative: locked out user cannot sign in', async () => {
    await app.login.login(USERS.lockedOut.username, USERS.lockedOut.password);
    await app.login.expectErrorMessage('Sorry, this user has been locked out');
    await expect(app.page).not.toHaveURL(/inventory\.html/);
  });

  // TC-01.9 — Negative: username case-sensitive (STANDARD_USER চলবে না)
  test('TC-01.9 | Negative: the username is case sensitive', async () => {
    await app.login.login(USERS.standard.username.toUpperCase(), PASSWORD);
    await app.login.expectErrorMessage('Username and password do not match any user in this service');
  });

  // TC-01.10 — Negative: username-এর আগে-পরে space থাকলে চলবে না
  test('TC-01.10 | Negative: leading or trailing spaces in the username are rejected', async () => {
    await app.login.login(` ${USERS.standard.username} `, PASSWORD);
    await app.login.expectErrorMessage('Username and password do not match any user in this service');
  });

  // TC-01.11 — Boundary: ১ character username
  test('TC-01.11 | Boundary: a one character username is rejected', async () => {
    await app.login.login(BOUNDARY.singleChar, BOUNDARY.singleChar);
    await app.login.expectErrorMessage('Username and password do not match any user in this service');
  });

  // TC-01.12 — Boundary: ২৫৬ character username crash করায় না
  test('TC-01.12 | Boundary: a 256 character username does not break the page', async () => {
    await app.login.login(BOUNDARY.longString, BOUNDARY.longString);
    await app.login.expectErrorMessage('Username and password do not match any user in this service');
    // Error handle হয়েছে মানে page টিকে আছে — এটাই boundary test-এর মূল দাবি
    await app.login.expectFormVisible();
  });

  // TC-01.13 — Boundary: শুধু space দেওয়া username খালি হিসেবে গণ্য নয়
  test('TC-01.13 | Boundary: whitespace only is not treated as an empty field', async () => {
    await app.login.login(BOUNDARY.whitespace, BOUNDARY.whitespace);
    // Space দেওয়া আছে, তাই "required" নয় — mismatch error আসে
    await app.login.expectErrorMessage('Username and password do not match any user in this service');
  });

  // TC-01.14 — Negative: SQL injection-এর মতো string reject হয়
  test('TC-01.14 | Negative: an SQL injection style string is rejected', async () => {
    await app.login.login(BOUNDARY.sqlLike, BOUNDARY.sqlLike);
    await app.login.expectErrorMessage('Username and password do not match any user in this service');
    await expect(app.page).not.toHaveURL(/inventory\.html/);
  });

  // TC-01.15 — Negative: script tag input execute হয় না (XSS check)
  test('TC-01.15 | Negative: a script tag input is not executed (XSS check)', async ({ page }) => {
    // Dialog খুললে ধরা পড়বে — XSS হলে alert আসত
    let dialogAppeared = false;
    page.on('dialog', async (d) => {
      dialogAppeared = true;
      await d.dismiss();
    });
    await app.login.login(BOUNDARY.scriptTag, BOUNDARY.scriptTag);
    await app.login.expectErrorMessage('Username and password do not match any user in this service');
    expect(dialogAppeared).toBe(false);
  });

  // TC-01.16 — Error banner-এর X button-এ click করলে banner চলে যায়
  test('TC-01.16 | Positive: the error banner closes on its X button', async () => {
    await app.login.login('', '');
    await expect(app.login.errorMessage).toBeVisible();
    await app.login.dismissError();
    await expect(app.login.errorMessage).toHaveCount(0);
  });

  // TC-01.17 — Password field masked থাকে (type=password)
  test('TC-01.17 | Positive: the password field is masked', async () => {
    await expect(app.login.passwordInput).toHaveAttribute('type', 'password');
  });

  // TC-01.19 — Logout-এর পর back button দিয়ে ফেরা যায় না
  test('TC-01.19 | Negative: the back button cannot restore a logged out session', async ({ page }) => {
    await app.login.login(USERS.standard.username, USERS.standard.password);
    await app.inventory.expectLoaded();
    await app.inventory.logout();
    await page.goBack();
    // Session শেষ, তাই inventory আর দেখানো উচিত নয়
    await expect(page).not.toHaveURL(/inventory\.html/);
  });
  // TC-01.21 — login page যে ৬টি username ঘোষণা করে, তালিকাটি হুবহু তাই
  test('TC-01.21 | Positive: the page lists exactly the six accepted usernames', async () => {
    const panel = (await app.login.credentialsPanel.innerText()).trim();
    // একটিও বাদ পড়েনি তা নিশ্চিত করা হচ্ছে — suite-এর user coverage-এর ভিত্তি এটাই
    for (const username of ACCEPTED_USERNAMES) expect(panel).toContain(username);
    // ঘোষিত তালিকার বাইরের কোনো username যেন ধরে না নিই
    const listed = panel.split('\n').map((l) => l.trim()).filter((l) => l.endsWith('_user'));
    expect(listed).toEqual([...ACCEPTED_USERNAMES]);
  });

  // TC-01.24 — Keyboard: password field-এ Enter চাপলেই login হয় (button click লাগে না)
  test('TC-01.24 | Positive: pressing Enter in the password field signs in', async () => {
    await app.login.usernameInput.fill(USERS.standard.username);
    await app.login.passwordInput.fill(USERS.standard.password);
    await app.login.passwordInput.press('Enter');
    await app.inventory.expectLoaded();
  });

  // TC-01.25 — Negative: খালি form-এ Enter চাপলেও validation error আসে
  test('TC-01.25 | Negative: pressing Enter on an empty form shows the username error', async () => {
    await app.login.passwordInput.press('Enter');
    await app.login.expectErrorMessage('Username is required');
  });
});
