import { test, expect } from '../../src/fixtures/index.js';
import { InventoryPage } from '../../src/pages/InventoryPage.js';

test('Dashboard — all inventory widgets load and display 6 items', async ({ authedPage }) => {
  const inventory = new InventoryPage(authedPage);
  await expect(inventory.title).toHaveText('Products');
  await expect(inventory.inventoryItems).toHaveCount(6);

  const names = await inventory.itemNames();
  const prices = await inventory.itemPrices();
  expect(names.length).toBe(6);
  expect(prices.every(p => p > 0)).toBe(true);
});
