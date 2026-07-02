import { test, expect } from '../../src/fixtures/index.js';
import { InventoryPage } from '../../src/pages/InventoryPage.js';

// This spec file name matches the `mobile` project regex in playwright.config.ts,
// so it only runs on the iPhone 13 device profile.
test('Dashboard responsive-layout — mobile viewport shows hamburger menu', async ({ authedPage }) => {
  const inv = new InventoryPage(authedPage);
  const size = authedPage.viewportSize();
  expect(size?.width).toBeLessThan(500);

  // Hamburger button is always present on SauceDemo, but on desktop it's often used with
  // side navigation. This test asserts the "always visible, always tappable" contract.
  await expect(inv.hamburgerButton).toBeVisible();
  await expect(inv.inventoryItems.first()).toBeVisible();
});
