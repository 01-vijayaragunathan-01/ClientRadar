// ─── Authentication, in a real browser ────────────────────────────────────────
// The normal path a user takes, plus the client-side rejections. These run
// against the real API and a dedicated end-to-end database.

import { expect, test } from '@playwright/test';
import { PASSWORD, registerViaUi, signOut, uniqueEmail } from './helpers';

test.describe('normal path', () => {
  test('a new provider can register and lands on the dashboard', async ({ page }) => {
    await registerViaUi(page);

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/good (morning|afternoon|evening)/i);
  });

  test('a registered provider can sign out and back in', async ({ page }) => {
    const email = await registerViaUi(page);

    await signOut(page);

    await page.fill('input[name="email"]', email);
    await page.fill('input[name="password"]', PASSWORD);
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL(/\/dashboard/, { timeout: 20_000 });
  });

  test('the session survives a page reload', async ({ page }) => {
    await registerViaUi(page);
    await page.reload();

    // An httpOnly cookie should still authenticate after a full reload.
    await expect(page).toHaveURL(/\/dashboard/);
  });
});

test.describe('invalid input is rejected in the browser', () => {
  test('a malformed email shows a message and does not navigate', async ({ page }) => {
    await page.goto('/register');

    await page.fill('input[name="name"]', 'Bad Email');
    await page.fill('input[name="email"]', 'not-an-email');
    await page.fill('input[name="password"]', PASSWORD);
    await page.fill('input[name="confirmPassword"]', PASSWORD);
    await page.click('button[type="submit"]');

    await expect(page.getByRole('alert').first()).toBeVisible();
    await expect(page).toHaveURL(/\/register/);
  });

  test('mismatched passwords are caught before the request is sent', async ({ page }) => {
    await page.goto('/register');

    await page.fill('input[name="name"]', 'Mismatch');
    await page.fill('input[name="email"]', uniqueEmail());
    await page.fill('input[name="password"]', PASSWORD);
    await page.fill('input[name="confirmPassword"]', 'something-else');
    await page.click('button[type="submit"]');

    await expect(page.getByText(/passwords do not match/i)).toBeVisible();
    await expect(page).toHaveURL(/\/register/);
  });

  test('a short password is rejected', async ({ page }) => {
    await page.goto('/register');

    await page.fill('input[name="name"]', 'Short Password');
    await page.fill('input[name="email"]', uniqueEmail());
    await page.fill('input[name="password"]', 'abc');
    await page.fill('input[name="confirmPassword"]', 'abc');
    await page.click('button[type="submit"]');

    await expect(page.getByText(/at least 8 characters/i)).toBeVisible();
  });

  test('wrong credentials show an error rather than signing in', async ({ page }) => {
    const email = await registerViaUi(page);

    await signOut(page);

    await page.fill('input[name="email"]', email);
    await page.fill('input[name="password"]', 'the-wrong-password');
    await page.click('button[type="submit"]');

    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });
});

test.describe('protected routes', () => {
  const routes = ['/dashboard', '/opportunities', '/saved', '/profile', '/settings'];

  for (const route of routes) {
    test(`${route} redirects to login when signed out`, async ({ page }) => {
      await page.goto(route);
      await expect(page).toHaveURL(/\/login/, { timeout: 15_000 });
    });
  }

  test('the admin area is not offered to an ordinary provider', async ({ page }) => {
    await registerViaUi(page);

    await expect(page.locator('aside')).not.toContainText('Admin');

    // And navigating straight there bounces back rather than rendering.
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15_000 });
  });
});
