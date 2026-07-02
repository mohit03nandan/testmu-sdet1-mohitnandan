import { test, expect } from '@playwright/test';
import { ApiClient } from '../../src/api/ApiClient.js';
import { PostList, User } from '../../src/api/schemas.js';

/**
 * Contract tests — validate the ACTUAL server response against our zod schemas.
 * This is where you catch backend drift *before* it silently breaks 20 other tests.
 *
 * Zod's `.parse()` throws with field-level errors ("expected string at data[0].title, got null"),
 * which propagates cleanly into the AI failure explainer and gives the LLM strong signal.
 */
test.describe('API — schema contract', () => {
  test('posts list conforms to schema', async ({ request }) => {
    const api = new ApiClient(request);
    const res = await api.listPosts();
    expect(res.status()).toBe(200);
    const parsed = PostList.parse(await res.json());
    expect(parsed.length).toBeGreaterThan(0);
  });

  test('user response has nested address + company shapes', async ({ request }) => {
    const api = new ApiClient(request);
    const res = await api.getUser(2);
    expect(res.status()).toBe(200);
    const parsed = User.parse(await res.json());
    expect(parsed.address.geo.lat).toMatch(/^-?\d+\.\d+$/);
    expect(parsed.address.geo.lng).toMatch(/^-?\d+\.\d+$/);
  });
});
