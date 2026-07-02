import { test, expect } from '@playwright/test';
import { ApiClient } from '../../src/api/ApiClient.js';

test.describe('API — error handling', () => {
  test('GET /posts/9999 returns 404 for a missing resource', async ({ request }) => {
    const api = new ApiClient(request);
    const res = await api.getPost(9999);
    expect(res.status()).toBe(404);
  });

  test('simulated 500 response surfaces as a server error', async ({ request }) => {
    const api = new ApiClient(request);
    const res = await api.simulateStatus(500);
    expect(res.status()).toBe(500);
  });

  test('simulated 503 response surfaces as service unavailable', async ({ request }) => {
    const api = new ApiClient(request);
    const res = await api.simulateStatus(503);
    expect(res.status()).toBe(503);
  });
});
