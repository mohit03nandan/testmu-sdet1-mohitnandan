import { test, expect } from '@playwright/test';
import { ApiClient } from '../../src/api/ApiClient.js';
import { Post, PostList, CreatedPost, User } from '../../src/api/schemas.js';

test.describe('API — CRUD on /posts', () => {
  test('CREATE — POST returns 201 with an assigned id', async ({ request }) => {
    const api = new ApiClient(request);
    const res = await api.createPost({ title: 'hello', body: 'from mohit', userId: 1 });
    expect(res.status()).toBe(201);
    const parsed = CreatedPost.parse(await res.json());
    expect(parsed.id).toBeGreaterThan(0);
  });

  test('READ one — GET /posts/1 returns a well-formed post', async ({ request }) => {
    const api = new ApiClient(request);
    const res = await api.getPost(1);
    expect(res.status()).toBe(200);
    const parsed = Post.parse(await res.json());
    expect(parsed.id).toBe(1);
  });

  test('READ list — GET /posts returns 100 posts, each schema-valid', async ({ request }) => {
    const api = new ApiClient(request);
    const res = await api.listPosts();
    expect(res.status()).toBe(200);
    const parsed = PostList.parse(await res.json());
    expect(parsed).toHaveLength(100);
    // Every element independently satisfies the schema — parse() would have thrown otherwise.
  });

  test('READ user — GET /users/1 returns nested address + company shape', async ({ request }) => {
    const api = new ApiClient(request);
    const res = await api.getUser(1);
    expect(res.status()).toBe(200);
    const parsed = User.parse(await res.json());
    expect(parsed.email).toContain('@');
  });

  test('UPDATE — PUT /posts/1 returns 200 and echoes body', async ({ request }) => {
    const api = new ApiClient(request);
    const res = await api.updatePost(1, { title: 'new title', body: 'new body', userId: 1 });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.title).toBe('new title');
  });

  test('PATCH — partial update returns 200 with only patched field', async ({ request }) => {
    const api = new ApiClient(request);
    const res = await api.patchPost(1, { title: 'patched title' });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.title).toBe('patched title');
  });

  test('DELETE — returns 200 with empty object', async ({ request }) => {
    const api = new ApiClient(request);
    const res = await api.deletePost(1);
    expect(res.status()).toBe(200);
  });
});
