// Diagnostic smoke test: confirms the end-to-end stack is wired correctly
// before the behavioural specs run. Kept in the suite because when an E2E run
// fails wholesale, the first question is always "was the API even reachable,
// and was the browser pointed at it?"

import { expect, test } from '@playwright/test';
import { API } from './helpers';

test('the API is reachable on the end-to-end port', async ({ request }) => {
  const response = await request.get(`${API}/health`);
  expect(response.ok()).toBe(true);

  const body = await response.json();
  expect(body.data.status).toBe('ok');
});

test('the browser calls the end-to-end API, not a developer server', async ({ page }) => {
  const apiCalls: string[] = [];

  page.on('request', (request) => {
    if (request.url().includes('/api/')) apiCalls.push(request.url());
  });

  // The app checks the session on load, which is enough to reveal the base URL
  // the bundle was built with.
  await page.goto('/dashboard');
  await page.waitForTimeout(2500);

  expect(apiCalls.length).toBeGreaterThan(0);
  // A call to :4000 here means client/.env won over the Playwright env, and
  // every auth spec would fail against the wrong database.
  expect(apiCalls.every((url) => url.startsWith(API))).toBe(true);
});
