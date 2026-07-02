import type { Page, Locator } from '@playwright/test';
import { BasePage } from './BasePage.js';

/**
 * InventoryPage = SauceDemo's post-login "dashboard".
 *
 * Design note: this exposes both raw locators (for assertions) and behavior methods
 * (for actions). The split is intentional — a test that needs to *assert* on a widget
 * should read the locator; a test that needs to *use* a widget calls the behavior method.
 * This is how Page Objects avoid becoming god-classes.
 */
export class InventoryPage extends BasePage {
  readonly path = '/inventory.html';

  readonly title: Locator;
  readonly sortDropdown: Locator;
  readonly inventoryItems: Locator;
  readonly cartBadge: Locator;
  readonly hamburgerButton: Locator;
  readonly menuLogout: Locator;

  constructor(page: Page) {
    super(page);
    this.title = page.locator('.title');
    this.sortDropdown = page.locator('[data-test="product-sort-container"]');
    this.inventoryItems = page.locator('.inventory_item');
    this.cartBadge = page.locator('.shopping_cart_badge');
    this.hamburgerButton = page.getByRole('button', { name: 'Open Menu' });
    this.menuLogout = page.getByTestId('logout-sidebar-link');
  }

  async itemNames(): Promise<string[]> {
    return this.inventoryItems.locator('.inventory_item_name').allTextContents();
  }

  async itemPrices(): Promise<number[]> {
    const texts = await this.inventoryItems.locator('.inventory_item_price').allTextContents();
    return texts.map(t => Number(t.replace('$', '')));
  }

  async sortBy(value: 'az' | 'za' | 'lohi' | 'hilo'): Promise<void> {
    await this.sortDropdown.selectOption(value);
  }

  async addFirstItemToCart(): Promise<void> {
    await this.inventoryItems.first().getByRole('button', { name: /add to cart/i }).click();
  }

  async openMenu(): Promise<void> {
    await this.hamburgerButton.click();
  }

  async logout(): Promise<void> {
    await this.openMenu();
    await this.menuLogout.click();
  }
}
