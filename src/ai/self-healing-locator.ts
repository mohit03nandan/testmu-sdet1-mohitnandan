/**
 * Self-Healing Locator — bonus agent that matches the JD's "self-healing test agent" ask.
 *
 * Flow when a primary Playwright locator fails to find its element within timeout:
 *   1. Check the on-disk cache (`.healing-cache.json`) for a previously-successful heal.
 *      If found and it still works → use it.
 *   2. Otherwise, snapshot the current DOM, ask the LLM for 3 alternate strategies.
 *   3. Try each in order; first one that resolves ≤1 element wins.
 *   4. Cache the winner keyed by (test file : original selector).
 *
 * Design pattern: Chain of Responsibility. The primary locator is the first handler; the AI
 * healer is the fallback handler. Cache is a memoization layer over the whole chain.
 *
 * Anti-abuse guardrail: healing is opt-in per-test via `heal: true` in the options — you don't
 * want silently-shifting locators masking real UI regressions across the whole suite.
 */
import type { Locator, Page } from '@playwright/test';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { z } from 'zod';
import { getAIClient } from './client.js';
import { HEALING_SYSTEM, buildHealingPrompt } from './prompts/self-healing.js';
import { log } from '../utils/logger.js';

const CACHE_PATH = '.healing-cache.json';

const HealSchema = z.object({
  strategies: z.array(z.object({
    kind: z.enum(['role', 'testId', 'label', 'placeholder', 'text', 'css']),
    value: z.string(),
    accessibleName: z.string().optional(),
    reasoning: z.string().optional(),
  })).min(1).max(3),
});

function loadCache(): Record<string, { kind: string; value: string; accessibleName?: string }> {
  if (!existsSync(CACHE_PATH)) return {};
  try { return JSON.parse(readFileSync(CACHE_PATH, 'utf-8')); } catch { return {}; }
}

function saveCache(cache: Record<string, unknown>): void {
  writeFileSync(CACHE_PATH, JSON.stringify(cache, null, 2));
}

function makeLocator(page: Page, s: z.infer<typeof HealSchema>['strategies'][number]): Locator {
  switch (s.kind) {
    case 'role':        return page.getByRole(s.value as Parameters<Page['getByRole']>[0], s.accessibleName ? { name: s.accessibleName } : undefined);
    case 'testId':      return page.getByTestId(s.value);
    case 'label':       return page.getByLabel(s.value);
    case 'placeholder': return page.getByPlaceholder(s.value);
    case 'text':        return page.getByText(s.value, { exact: true });
    case 'css':         return page.locator(s.value);
  }
}

export async function healLocator(
  page: Page,
  originalSelector: string,
  cacheKey: string,
): Promise<Locator | null> {
  const cache = loadCache();

  if (cache[cacheKey]) {
    const cached = cache[cacheKey];
    const loc = makeLocator(page, cached as z.infer<typeof HealSchema>['strategies'][number]);
    if (await loc.count() === 1) {
      log.ai(`Healed via cache: ${originalSelector} → ${cached.kind}(${cached.value})`);
      return loc;
    }
    log.warn('Cached heal no longer works — regenerating.');
  }

  log.ai(`Asking LLM to heal locator: ${originalSelector}`);
  const domSnippet = (await page.content())
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .slice(0, 6000);

  const client = getAIClient();
  let result;
  try {
    result = await client.object(
      HEALING_SYSTEM,
      buildHealingPrompt({ failedSelector: originalSelector, domSnippet }),
      HealSchema,
    );
  } catch (err) {
    log.err(`Healing LLM call failed: ${(err as Error).message}`);
    return null;
  }

  for (const strategy of result.strategies) {
    const loc = makeLocator(page, strategy);
    const count = await loc.count();
    if (count === 1) {
      cache[cacheKey] = strategy;
      saveCache(cache);
      log.ok(`Healed: ${originalSelector} → ${strategy.kind}(${strategy.value})`);
      return loc;
    }
    log.dim(`  strategy ${strategy.kind}(${strategy.value}) matched ${count} elements — skipping`);
  }

  log.err(`All healing strategies failed for ${originalSelector}`);
  return null;
}
