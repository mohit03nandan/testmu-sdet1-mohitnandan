import { test, expect } from '../../src/fixtures/index.js';
import { InventoryPage } from '../../src/pages/InventoryPage.js';

/**
 * SauceDemo doesn't have roles, but it has a `problem_user` whose UI renders broken images.
 * We use that as a proxy for "the same page behaves differently for different user profiles".
 *
 * The pattern being demonstrated:
 *   - Same route, different DOM depending on identity
 *   - Test asserts the *identity-specific* signal, not the generic layout
 */
/**
 * Waits for every product image to have a `src` set. Without this, the test can race
 * the DOM under Firefox where lazy-load can leave `src` empty for the first paint.
 * This is exactly the sort of race the AI classifier would flag as "flaky" — we're
 * demonstrating the *fix* here (deterministic wait) rather than the *anti-pattern* (sleep).
 */
async function waitForImagesLoaded(inv: InventoryPage) {
  await expect(inv.inventoryItems).toHaveCount(6);
  await inv.inventoryItems.first().locator('img.inventory_item_img').waitFor({ state: 'visible' });
  // All 6 image src attributes must be non-empty.
  await expect.poll(async () => {
    const srcs = await inv.inventoryItems.locator('img.inventory_item_img').evaluateAll(
      (els) => els.map(e => (e as HTMLImageElement).src),
    );
    return srcs.every(s => s.length > 0);
  }, { timeout: 10_000 }).toBe(true);
}

test.describe('Dashboard — user profile affects rendered state', () => {
  test('standard_user sees normal product images', async ({ authedPage }) => {
    const inv = new InventoryPage(authedPage);
    await waitForImagesLoaded(inv);
    const imgSrcs = await inv.inventoryItems.locator('img.inventory_item_img').evaluateAll(
      (els) => els.map(e => (e as HTMLImageElement).src),
    );
    const unique = new Set(imgSrcs);
    expect(unique.size).toBeGreaterThan(1);
  });

  test('problem_user shows the "broken image" for every item', async ({ page, loginAs }) => {
    await loginAs('problem');
    const inv = new InventoryPage(page);
    await expect(inv.title).toHaveText('Products');
    await waitForImagesLoaded(inv);
    const imgSrcs = await inv.inventoryItems.locator('img.inventory_item_img').evaluateAll(
      (els) => els.map(e => (e as HTMLImageElement).src),
    );
    // Problem user: all images collapse to the same "broken" src
    const unique = new Set(imgSrcs);
    expect(unique.size).toBe(1);
  });
});
