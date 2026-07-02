/**
 * BasePage — parent of every Page Object.
 *
 * Encapsulates:
 *   - the Page reference (composition over inheritance for the raw Playwright API)
 *   - the self-healing hook (opt-in per method)
 *   - convenience waits that survive naive locator drift
 *
 * Design note: I intentionally do NOT wrap every `.click()` in healing logic. Blanket healing
 * is an anti-pattern — it hides UI regressions. Healing is exposed as an *explicit* method
 * `this.healingLocator(primary, cacheKey)` that a Page Object calls when it wants that
 * behavior. Trade-off: a few extra lines vs. deterministic tests. I chose determinism.
 */
import type { Page, Locator } from '@playwright/test';
import { healLocator } from '../ai/self-healing-locator.js';

export abstract class BasePage {
  constructor(protected readonly page: Page) {}

  abstract readonly path: string;

  async goto(): Promise<void> {
    await this.page.goto(this.path);
  }

  /**
   * Returns the primary locator if it resolves to exactly 1 element; otherwise asks the
   * AI healer for a working alternate. Cached to disk so subsequent runs are fast + free.
   */
  protected async healingLocator(primarySelector: string, cacheKey: string): Promise<Locator> {
    const primary = this.page.locator(primarySelector);
    const count = await primary.count().catch(() => 0);
    if (count === 1) return primary;

    if (process.env.AI_SELF_HEALING === 'false') {
      return primary; // fall through to normal failure — user opted out
    }
    const healed = await healLocator(this.page, primarySelector, cacheKey);
    if (healed) return healed;
    return primary; // return original so the eventual assertion produces a natural error
  }
}
