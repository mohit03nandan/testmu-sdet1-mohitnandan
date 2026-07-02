import { test, expect } from '../../src/fixtures/index.js';
import { LoginPage, USERS } from '../../src/pages/LoginPage.js';
import { InventoryPage } from '../../src/pages/InventoryPage.js';

test.describe('Login — valid credentials', () => {
  test('standard user reaches inventory page', async ({ page }) => {
    const login = new LoginPage(page);
    await login.goto();
    await login.login(USERS.standard.username, USERS.standard.password);

    const inventory = new InventoryPage(page);
    await expect(page).toHaveURL(/.*inventory\.html/);
    await expect(inventory.title).toHaveText('Products');
    await expect(inventory.inventoryItems).toHaveCount(6);
  });
});
