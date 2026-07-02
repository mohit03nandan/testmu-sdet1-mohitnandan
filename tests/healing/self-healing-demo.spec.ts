/**
 * Self-Healing Locator — demonstration test.
 *
 * This spec deliberately uses a BROKEN primary selector to trigger the AI healer.
 * The healer:
 *   1. Detects that the primary matches 0 elements
 *   2. Snapshots the DOM
 *   3. Asks the LLM for 3 alternate strategies
 *   4. Tries each; picks the one that matches exactly 1 element
 *   5. Caches the winner to .healing-cache.json for zero-cost subsequent runs
 *
 * The FIRST run makes a real LLM call. Subsequent runs are free (cache hit).
 *
 * NOTE: skipped by default so the CI cost stays bounded. Run explicitly with:
 *   npm test -- --project=chromium tests/healing
 */
import { test, expect } from '../../src/fixtures/index.js';
import { LoginPage, USERS } from '../../src/pages/LoginPage.js';
import { InventoryPage } from '../../src/pages/InventoryPage.js';

test.describe('Self-healing locator', () => {
  test.skip(process.env.RUN_HEALING_DEMO !== 'true', 'Set RUN_HEALING_DEMO=true to run this demo (makes a real LLM call)');

  test('recovers from a broken username selector via AI', async ({ page }) => {
    const login = new LoginPage(page);
    await login.goto();
    // This method uses a deliberately-wrong `[data-test="username-DOES-NOT-EXIST"]`
    // The BasePage healer proxies to the LLM, which should return `getByTestId('username')`.
    await login.loginWithBrokenSelector(USERS.standard.username, USERS.standard.password);

    const inventory = new InventoryPage(page);
    await expect(inventory.title).toHaveText('Products');
  });
});
