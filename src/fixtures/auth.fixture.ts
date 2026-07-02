/**
 * Auth fixture — returns a Page already logged in as the requested SauceDemo user.
 *
 * Why this pattern beats a beforeEach hook:
 *   - Fixtures are cached per-worker via storageState if we choose; hooks are re-run every test.
 *   - Requesting `authedPage` in a test is *self-documenting* — you can see the dependency.
 *   - Playwright records fixture setup as a separate step in the report, easier to debug.
 */
import type { Page } from '@playwright/test';
import { aiTest } from './ai.fixture.js';
import { LoginPage, USERS } from '../pages/LoginPage.js';

type AuthedPageOptions = keyof typeof USERS;

export const test = aiTest.extend<{
  authedPage: Page;
  loginAs: (user: AuthedPageOptions) => Promise<Page>;
}>({
  authedPage: async ({ page }, use) => {
    const login = new LoginPage(page);
    await login.goto();
    await login.login(USERS.standard.username, USERS.standard.password);
    await page.waitForURL('**/inventory.html');
    await use(page);
  },

  loginAs: async ({ page }, use) => {
    const helper = async (user: AuthedPageOptions): Promise<Page> => {
      const login = new LoginPage(page);
      await login.goto();
      const { username, password } = USERS[user];
      await login.login(username, password);
      return page;
    };
    await use(helper);
  },
});

export { expect } from '@playwright/test';
