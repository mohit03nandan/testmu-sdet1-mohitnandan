import { test, expect } from '../../src/fixtures/index.js';
import { LoginPage, USERS } from '../../src/pages/LoginPage.js';

test('Login — locked-out user is blocked with a distinct error', async ({ page }) => {
  const login = new LoginPage(page);
  await login.goto();
  await login.login(USERS.locked.username, USERS.locked.password);

  await expect(login.errorBanner).toBeVisible();
  await expect(login.errorBanner).toContainText(/locked out/i);
  await expect(page).not.toHaveURL(/inventory/);
});
