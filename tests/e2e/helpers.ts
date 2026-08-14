// ─── End-to-end helpers ───────────────────────────────────────────────────────

import type { Page } from '@playwright/test';

export const API = 'http://localhost:4001/api';

let counter = 0;

export function uniqueEmail(prefix = 'e2e'): string {
  counter += 1;
  return `${prefix}-${Date.now()}-${counter}@clientradar.test`;
}

export const PASSWORD = 'e2e-password-123';

/**
 * Registers through the real UI form. Slower than calling the API, but it is
 * the path a user actually takes, so it exercises the client-side validation,
 * the request, the cookie and the post-login redirect together.
 */
export async function registerViaUi(page: Page, email = uniqueEmail()): Promise<string> {
  await page.goto('/register');

  await page.fill('input[name="name"]', 'E2E Provider');
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', PASSWORD);
  await page.fill('input[name="confirmPassword"]', PASSWORD);
  await page.click('button[type="submit"]');

  await page.waitForURL('**/dashboard', { timeout: 20_000 });
  return email;
}

/**
 * Creates an account and a line of work through the API, then loads the app so
 * the session cookie is in place. Used by specs whose subject is not
 * registration itself — it keeps them fast and focused.
 */
export async function signInWithNiche(page: Page, email = uniqueEmail()): Promise<string> {
  await page.goto('/');

  const created = await page.evaluate(
    async ({ api, email, password }) => {
      const register = await fetch(`${api}/auth/register`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'E2E Provider', email, password, confirmPassword: password }),
      });
      if (!register.ok) return { ok: false, step: 'register', status: register.status };

      // Saving a profile also creates the matching line of work, which is what
      // discovery scores against.
      const profile = await fetch(`${api}/ai/save-provider-profile`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: 'I build websites for restaurants and cafes in Chennai.',
          profile: {
            professionalType: 'Web developer',
            services: ['website_dev', 'online_menu'],
            targetIndustries: ['restaurant', 'cafe'],
            budget: { min: 20000, max: 60000 },
            location: { city: 'Chennai', radiusKm: 25 },
          },
        }),
      });
      if (!profile.ok) return { ok: false, step: 'profile', status: profile.status };

      return { ok: true };
    },
    { api: API, email, password: PASSWORD }
  );

  if (!created.ok) {
    throw new Error(`Test setup failed at ${created.step} (HTTP ${created.status})`);
  }

  return email;
}

/**
 * Signs out via the sidebar control.
 *
 * Scoped deliberately: two sign-out buttons exist — an icon in the sidebar and
 * a text link on Settings — so a loose /sign out/i match hits both and
 * Playwright's strict mode rejects it.
 */
export async function signOut(page: Page): Promise<void> {
  await page.locator('aside').getByRole('button', { name: 'Sign out', exact: true }).click();
  await page.waitForURL('**/login', { timeout: 15_000 });
}
