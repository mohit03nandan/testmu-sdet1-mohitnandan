/**
 * Zod schemas for API responses (JSONPlaceholder + httpbin).
 *
 * Why zod not TypeScript types alone:
 *   - TypeScript types disappear at runtime. Zod validates the *actual* response shape.
 *   - Catches server-side contract drift before your test assertions fail cryptically.
 *   - Same library also validates LLM structured output — one library, one mental model.
 */
import { z } from 'zod';

// JSONPlaceholder — /posts, /users
export const Post = z.object({
  userId: z.number().int().positive(),
  id: z.number().int().positive(),
  title: z.string().min(1),
  body: z.string().min(1),
});

export const PostList = z.array(Post);

export const CreatedPost = z.object({
  id: z.number().int().positive(),
  // These are optional because JSONPlaceholder echoes back only what was sent.
  title: z.string().optional(),
  body: z.string().optional(),
  userId: z.number().optional(),
});

export const User = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1),
  username: z.string().min(1),
  email: z.string().email(),
  address: z.object({
    street: z.string(),
    city: z.string(),
    zipcode: z.string(),
    geo: z.object({ lat: z.string(), lng: z.string() }),
  }),
  phone: z.string(),
  website: z.string(),
  company: z.object({ name: z.string() }).passthrough(),
});

// httpbin bearer-token response
export const BearerAuthResponse = z.object({
  authenticated: z.literal(true),
  token: z.string(),
});

export type PostT = z.infer<typeof Post>;
