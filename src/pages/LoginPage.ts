/**
 * LoginPage — SauceDemo login screen.
 *
 * Interview cheat sheet:
 *   - Locators live here, never in tests. Tests describe *behavior*.
 *   - Public methods represent user *intents*, not UI operations. `login()` not `clickLoginButton()`.
 *   - Returns Locators (not strings) for assertion targets — lets tests use Playwright's
 *     web-first assertions with auto-waiting.
 */
import type { Page, Locator } from '@playwright/test';
import { BasePage } from './BasePage.js';

export class LoginPage extends BasePage {
  readonly path = '/';

  readonly username: Locator;
  readonly password: Locator;
  readonly submit: Locator;
  readonly errorBanner: Locator;

  constructor(page: Page) {
    super(page);
    this.username = page.getByTestId('username');
    this.password = page.getByTestId('password');
    this.submit = page.getByTestId('login-button');
    this.errorBanner = page.locator('[data-test="error"]');
  }

  async login(user: string, pass: string): Promise<void> {
    await this.username.fill(user);
    await this.password.fill(pass);
    await this.submit.click();
  }

  /** Deliberately hits a broken selector to trigger self-healing — used in the demo test. */
  async loginWithBrokenSelector(user: string, pass: string): Promise<void> {
    const healed = await this.healingLocator(
      '[data-test="username-DOES-NOT-EXIST"]',
      'LoginPage:username',
    );
    await healed.fill(user);
    await this.password.fill(pass);
    await this.submit.click();
  }
}

export const USERS = {
  standard: { username: 'standard_user', password: 'secret_sauce' },
  locked:   { username: 'locked_out_user', password: 'secret_sauce' },
  problem:  { username: 'problem_user', password: 'secret_sauce' },
  performance: { username: 'performance_glitch_user', password: 'secret_sauce' },
} as const;
