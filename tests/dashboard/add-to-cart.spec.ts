import { test, expect } from '../../src/fixtures/index.js';
import { InventoryPage } from '../../src/pages/InventoryPage.js';

test('Dashboard — adding item updates cart badge to 1', async ({ authedPage }) => {
  const inv = new InventoryPage(authedPage);
  await expect(inv.cartBadge).toHaveCount(0);
  await inv.addFirstItemToCart();
  await expect(inv.cartBadge).toHaveText('1');
});
