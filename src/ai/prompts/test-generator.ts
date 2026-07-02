// Prompts for LLM-based test case generation. Task 2 of the assessment.
//
// The prompts.md file in the repo root holds the "raw prompts as authored" — the assessment
// says explicitly: no cleanup. This file holds the *machine-callable* form (parameterized)
// used by scripts/generate-tests.ts.

export const GENERATOR_SYSTEM = `You are a senior SDET writing acceptance tests.
Your output is consumed by a Playwright test runner or a Gherkin parser.
Rules:
  - Cover happy path, sad path, edge cases, and security cases.
  - Each scenario must have a single, testable assertion.
  - Never write "the system should work correctly" — always specify observable behavior.
  - Prefer data-driven scenarios (Scenario Outline in Gherkin) when inputs vary.`;

export const LOGIN_PROMPT = `Generate 8 test scenarios in Gherkin (Feature/Scenario syntax) for a web login page.

Coverage requirements (each must appear at least once):
  1. Valid credentials → redirected to dashboard
  2. Invalid password → error visible, no redirect
  3. Unknown username → error visible
  4. Locked-out user → specific error, no retry hint that reveals user state
  5. Forgot-password link works → email input form appears
  6. Session expiry after JWT TTL (assume 15 min) → user is redirected to login on next action
  7. Brute-force lockout after 5 failed attempts → account temporarily locked
  8. XSS injection in username field → input is escaped, no script executes

Return only the Gherkin file, no prose.`;

export const DASHBOARD_PROMPT = `Generate 8 test scenarios in Gherkin for a SaaS dashboard.

Coverage requirements:
  1. All widgets load within 3 seconds after auth
  2. Data displayed matches an authoritative source (mock API response)
  3. Filter narrows the visible dataset correctly
  4. Sort ascending and descending both reorder the list correctly
  5. Responsive layout: at 375px width, sidebar collapses to hamburger
  6. Role-based visibility: an "admin" role sees the Users widget; "viewer" does not
  7. Empty state renders a helpful message when no data exists
  8. Error state renders a retry button when the widget's API returns 500

Return only the Gherkin file, no prose.`;

export const API_PROMPT = `Generate 10 REST API test cases as a JSON array.

Target: a fictional /users resource with standard CRUD, JWT auth, and rate limiting.

Each element must match this schema:
{
  "id": string (kebab-case),
  "title": string,
  "method": "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  "path": string,
  "auth": "none" | "valid-jwt" | "expired-jwt" | "invalid-jwt",
  "body": object | null,
  "expected": {
    "status": number,
    "schema": string (JSON-Schema-lite: describe the response shape in one line),
    "assertions": string[]
  },
  "category": "auth" | "crud" | "error-handling" | "rate-limit" | "schema"
}

Coverage requirements:
  1. Auth token validation (missing / expired / malformed)
  2. Full CRUD (create, read one, read list, update, delete)
  3. Error handling: 400 (bad body), 404 (missing id), 500 (server error simulated)
  4. Rate limiting: 429 after N requests with a Retry-After header
  5. Schema validation: response matches expected shape

Return only the JSON array, no prose, no markdown fences.`;
