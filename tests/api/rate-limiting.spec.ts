import { test, expect } from '@playwright/test';
import { ApiClient } from '../../src/api/ApiClient.js';

/**
 * Neither JSONPlaceholder nor httpbin enforces rate limits under normal test load, so this
 * spec exercises the *test pattern* for rate-limit contracts:
 *   1. Fire N concurrent requests.
 *   2. IF any 429s come back, assert the contract (Retry-After present, valid).
 *   3. Otherwise, mark the test as skipped with a clear reason — never a "false green".
 *
 * When we point this suite at a real, rate-limited API, this test unblocks itself.
 */
test('API — rate-limit contract is respected if enforced', async ({ request }) => {
  const api = new ApiClient(request);
  const results = await Promise.all(
    Array.from({ length: 30 }, () => api.listPosts()),
  );

  const rateLimited = results.filter(r => r.status() === 429);
  if (rateLimited.length === 0) {
    test.info().annotations.push({
      type: 'skip-reason',
      description: 'Target API did not enforce rate limits in this window — nothing to assert.',
    });
    test.skip();
    return;
  }

  for (const r of rateLimited) {
    const retryAfter = r.headers()['retry-after'];
    expect(retryAfter, 'a 429 must include Retry-After').toBeTruthy();
    expect(Number(retryAfter)).not.toBeNaN();
  }
});
