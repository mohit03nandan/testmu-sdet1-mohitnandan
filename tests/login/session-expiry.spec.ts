import { test, expect } from '../../src/fixtures/index.js';
import { LoginPage, USERS } from '../../src/pages/LoginPage.js';

/**
 * SauceDemo uses a `session-username` cookie. Deleting it simulates session expiry
 * — the next navigation should bounce us back to /.
 * This is the pattern for testing session invalidation without waiting real TTL time.
 */
test('Login — session expiry redirects to login', async ({ page, context }) => {
  const login = new LoginPage(page);
  await login.goto();
  await login.login(USERS.standard.username, USERS.standard.password);
  await expect(page).toHaveURL(/inventory/);

  // Simulate expiry: nuke the session cookie.
  await context.clearCookies();

  await page.goto('/inventory.html');
  // SauceDemo shows an error banner on /inventory.html when unauthorized.
  await expect(login.errorBanner).toBeVisible();
});
