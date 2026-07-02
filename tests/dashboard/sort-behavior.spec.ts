import { test, expect } from '../../src/fixtures/index.js';
import { InventoryPage } from '../../src/pages/InventoryPage.js';

test.describe('Dashboard — sort', () => {
  test('sorts A→Z alphabetically', async ({ authedPage }) => {
    const inv = new InventoryPage(authedPage);
    await inv.sortBy('az');
    const names = await inv.itemNames();
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
  });

  test('sorts Z→A alphabetically', async ({ authedPage }) => {
    const inv = new InventoryPage(authedPage);
    await inv.sortBy('za');
    const names = await inv.itemNames();
    expect(names).toEqual([...names].sort((a, b) => b.localeCompare(a)));
  });

  test('sorts price low → high', async ({ authedPage }) => {
    const inv = new InventoryPage(authedPage);
    await inv.sortBy('lohi');
    const prices = await inv.itemPrices();
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });

  test('sorts price high → low', async ({ authedPage }) => {
    const inv = new InventoryPage(authedPage);
    await inv.sortBy('hilo');
    const prices = await inv.itemPrices();
    expect(prices).toEqual([...prices].sort((a, b) => b - a));
  });
});
