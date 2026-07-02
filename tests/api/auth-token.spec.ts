import { test, expect } from '@playwright/test';
import { ApiClient } from '../../src/api/ApiClient.js';
import { BearerAuthResponse } from '../../src/api/schemas.js';

test.describe('API — auth token', () => {
  test('bearer request without token returns 401', async ({ request }) => {
    const api = new ApiClient(request);
    const res = await api.bearerCheck(null);
    expect(res.status()).toBe(401);
  });

  test('bearer request with a valid token returns 200 and echoes it', async ({ request }) => {
    const api = new ApiClient(request);
    const token = 'sdet1-test-token-abc123';
    const res = await api.bearerCheck(token);
    expect(res.status()).toBe(200);
    const parsed = BearerAuthResponse.parse(await res.json());
    expect(parsed.token).toBe(token);
    expect(parsed.authenticated).toBe(true);
  });

  test('malformed Authorization header (missing "Bearer") returns 401', async ({ request }) => {
    // Not using the client wrapper here — we want to send a *broken* header.
    // Same reasoning as ApiClient.ts: httpbingo mirror over httpbin.org for CI reliability.
    const res = await request.get('https://httpbingo.org/bearer', {
      headers: { Authorization: 'not-a-bearer-token' },
      timeout: 20_000,
    });
    expect(res.status()).toBe(401);
  });
});
