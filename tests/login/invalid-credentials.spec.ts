import { test, expect } from '../../src/fixtures/index.js';
import { LoginPage } from '../../src/pages/LoginPage.js';

test.describe('Login — invalid credentials', () => {
  test('wrong password shows error banner', async ({ page }) => {
    const login = new LoginPage(page);
    await login.goto();
    await login.login('standard_user', 'wrong_password');

    await expect(login.errorBanner).toBeVisible();
    await expect(login.errorBanner).toContainText(/username and password do not match/i);
    await expect(page).not.toHaveURL(/inventory/);
  });

  test('unknown username shows same error (no user enumeration)', async ({ page }) => {
    const login = new LoginPage(page);
    await login.goto();
    await login.login('does_not_exist', 'secret_sauce');

    await expect(login.errorBanner).toBeVisible();
    // Security check: same error text as wrong-password to avoid leaking whether the user exists.
    await expect(login.errorBanner).toContainText(/username and password do not match/i);
  });

  test('empty submission surfaces a validation error', async ({ page }) => {
    const login = new LoginPage(page);
    await login.goto();
    await login.submit.click();
    await expect(login.errorBanner).toContainText(/username is required/i);
  });
});
