/**
 * API client for the test suite.
 *
 * Design choice: two upstreams, wrapped behind one class.
 *   - JSONPlaceholder (https://jsonplaceholder.typicode.com) — public, stable, supports CRUD.
 *   - httpbin.org — public, gives us auth (bearer), status-code injection, and delays.
 *
 * We compose them because neither one alone covers auth + CRUD + error-injection.
 *
 * Uses Playwright's `APIRequestContext` (not fetch/axios) so:
 *   - API traces appear in the same HTML report as UI traces
 *   - Cookies/state can be shared with a browser context
 *   - Zero extra dependency
 */
import type { APIRequestContext, APIResponse } from '@playwright/test';

const JSON_PLACEHOLDER = 'https://jsonplaceholder.typicode.com';
// Using httpbingo.org (Go rewrite of httpbin by same author, mreiferson/go-httpbin) instead of
// httpbin.org because httpbin.org intermittently blocks cloud data-center IPs including
// GitHub Actions runners. httpbingo is a drop-in API replacement.
const HTTPBIN = 'https://httpbingo.org';

export class ApiClient {
  constructor(private readonly request: APIRequestContext) {}

  // ─── JSONPlaceholder — CRUD ──────────────────────────────────────

  listPosts(): Promise<APIResponse> {
    return this.request.get(`${JSON_PLACEHOLDER}/posts`);
  }

  getPost(id: number): Promise<APIResponse> {
    return this.request.get(`${JSON_PLACEHOLDER}/posts/${id}`);
  }

  getUser(id: number): Promise<APIResponse> {
    return this.request.get(`${JSON_PLACEHOLDER}/users/${id}`);
  }

  createPost(body: { title: string; body: string; userId: number }): Promise<APIResponse> {
    return this.request.post(`${JSON_PLACEHOLDER}/posts`, { data: body });
  }

  updatePost(id: number, body: { title?: string; body?: string; userId?: number }): Promise<APIResponse> {
    return this.request.put(`${JSON_PLACEHOLDER}/posts/${id}`, { data: body });
  }

  patchPost(id: number, body: Partial<{ title: string; body: string }>): Promise<APIResponse> {
    return this.request.patch(`${JSON_PLACEHOLDER}/posts/${id}`, { data: body });
  }

  deletePost(id: number): Promise<APIResponse> {
    return this.request.delete(`${JSON_PLACEHOLDER}/posts/${id}`);
  }

  // ─── httpbin — auth simulation ───────────────────────────────────

  /** /bearer returns 200 with the token if Authorization: Bearer <token> is present, else 401. */
  bearerCheck(token: string | null): Promise<APIResponse> {
    const headers: Record<string, string> = {};
    if (token !== null) headers['Authorization'] = `Bearer ${token}`;
    // Longer timeout because httpbingo cold-starts on some regions; still bounded so we fail fast on outages.
    return this.request.get(`${HTTPBIN}/bearer`, { headers, timeout: 20_000 });
  }

  /** /status/{code} echoes any HTTP status — useful for 4xx/5xx path tests. */
  simulateStatus(code: number): Promise<APIResponse> {
    return this.request.get(`${HTTPBIN}/status/${code}`, { timeout: 20_000 });
  }
}
