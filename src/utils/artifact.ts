// Helpers for capturing test-time context that we hand to the LLM.
// The goal: send enough signal for a useful explanation, not so much we blow the token budget.

import type { Page } from '@playwright/test';

/**
 * Trims a full page HTML down to the "interesting" region:
 *  - keeps <head> title/meta (useful for context)
 *  - keeps body but strips <script>, <style>, and inline SVG data
 *  - caps total length
 */
export async function captureDomSnippet(page: Page, maxChars = 4000): Promise<string> {
  try {
    const html = await page.content();
    const stripped = html
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/data:image\/[^"']*/g, '<image-data-removed>')
      .replace(/\s+/g, ' ');
    return stripped.length > maxChars ? stripped.slice(0, maxChars) + '\n<!-- ...trimmed... -->' : stripped;
  } catch {
    return '<dom capture failed>';
  }
}

/**
 * Attaches a console-error and failed-request listener to a page.
 * Returns getters for the collected data. Register EARLY (in a fixture).
 */
export function attachConsoleAndNetworkCapture(page: Page) {
  const consoleErrors: string[] = [];
  const networkFailures: string[] = [];

  page.on('console', msg => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', err => {
    consoleErrors.push(`pageerror: ${err.message}`);
  });
  page.on('requestfailed', req => {
    networkFailures.push(`${req.method()} ${req.url()} — ${req.failure()?.errorText ?? 'unknown'}`);
  });
  page.on('response', res => {
    if (res.status() >= 500) networkFailures.push(`${res.status()} ${res.request().method()} ${res.url()}`);
  });

  return {
    getConsoleErrors: () => [...consoleErrors],
    getNetworkFailures: () => [...networkFailures],
  };
}
