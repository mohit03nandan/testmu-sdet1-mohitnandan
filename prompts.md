# Prompts Log — Task 2

> The assessment says "no cleaning up after the fact". These are the prompts *as I wrote them*,
> including the bad first drafts. I've kept the iterations so you can see the evolution.
>
> The machine-callable versions of the final prompts live in
> `src/ai/prompts/test-generator.ts` — those are the ones `npm run generate` actually executes.

**Tool used:** Anthropic Claude (Sonnet 4.6) via `@ai-sdk/anthropic`.
**Also cross-checked with:** Groq Llama 3.3 70B (as a "second opinion" sanity check).

---

## Login module

### v1 — vague, kept intentionally

```
Generate test cases for a login page.
```

**Why this failed:** returned 4 generic scenarios, no security cases, no edge cases, and no
consistent format (mixed prose and Given/When/Then). No way to auto-parse it.

### v2 — added role + format

```
You are a QA engineer. Generate test scenarios in Gherkin format for a login page.
Cover valid login, invalid credentials, forgot password, session expiry, and brute-force lockout.
```

**Why still not great:** got Gherkin, but every scenario ended with vague assertions like
"the user is logged in" without specifying *how you'd observe that*. Also missed XSS.

### v3 — final (this is what `test-generator.ts` sends)

```
Generate 8 test scenarios in Gherkin (Feature/Scenario syntax) for a web login page.

Coverage requirements (each must appear at least once):
  1. Valid credentials → redirected to dashboard
  2. Invalid password → error visible, no redirect
  3. Unknown username → error visible
  4. Locked-out user → specific error, no retry hint that reveals user state
  5. Forgot-password link works → email input form appears
  6. Session expiry after JWT TTL (assume 15 min) → user is redirected to login on next action
  7. Brute-force lockout after 5 failed attempts → account temporarily locked
  8. XSS injection in username field → input is escaped, no script executes

Return only the Gherkin file, no prose.
```

**Why this works:**
- Numbered coverage requirements let me *verify* every case is present.
- "Return only" prevents the LLM from wrapping in ```gherkin fences or commentary.
- The parenthetical assumption ("assume 15 min") shortcuts follow-up clarifications.
- Security cases (locked-out no-hint, XSS) are called out explicitly — LLMs miss these otherwise.

---

## Dashboard module

### v1

```
Write test cases for a dashboard page.
```

**Why this failed:** the LLM hallucinated a specific dashboard (charts, revenue) that doesn't
match any real product. No way to generalize.

### v2

```
Write Gherkin scenarios for a generic SaaS admin dashboard covering widget loading,
data accuracy, filtering, sorting, responsive layout, and role-based visibility.
```

**Why still not great:** each scenario used a different vocabulary — sometimes "widget", sometimes
"card", sometimes "tile". Couldn't map to a real page object.

### v3 — final

```
Generate 8 test scenarios in Gherkin for a SaaS dashboard.

Coverage requirements:
  1. All widgets load within 3 seconds after auth
  2. Data displayed matches an authoritative source (mock API response)
  3. Filter narrows the visible dataset correctly
  4. Sort ascending and descending both reorder the list correctly
  5. Responsive layout: at 375px width, sidebar collapses to hamburger
  6. Role-based visibility: an "admin" role sees the Users widget; "viewer" does not
  7. Empty state renders a helpful message when no data exists
  8. Error state renders a retry button when the widget's API returns 500

Return only the Gherkin file, no prose.
```

**Why this works:** concrete thresholds ("within 3 seconds", "at 375px"), specific role names,
and coverage of empty/error states — those are the cases junior candidates skip.

---

## REST API module

### v1

```
Give me API test cases.
```

**Why this failed:** No target endpoint, no format. Got a random assortment.

### v2

```
Generate REST API test cases in JSON for a /users resource with CRUD and JWT auth.
```

**Why still not great:** JSON structure varied — sometimes `expected_status`, sometimes
`status`, sometimes nested under `response`. Not machine-consumable.

### v3 — final

```
Generate 10 REST API test cases as a JSON array.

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

Return only the JSON array, no prose, no markdown fences.
```

**Why this works:** giving the LLM the exact target schema (with enum values) means the output is
schema-validated (`z.parse()`) with zero repair logic — a huge quality-of-life win for downstream tooling.

---

## Failure-explainer prompt (runtime — Task 3 A)

```
System: You are a senior SDET reviewing a failed end-to-end test. Your job: explain what likely
broke in plain English and propose one concrete fix. Be terse — a debugging engineer will read
this at 2am. Never speculate wildly. If the evidence is thin, say "Not enough signal — inspect X".

User:
## Test
<test title>

## Error
<stack + message>

## Stack (top 10 lines)
<trimmed stack>

## Browser console errors
- <console errors>

## Failed network requests
- <5xx responses>

## DOM (trimmed)
<4000 chars of trimmed HTML>

## Task
Respond in this exact format:

**What broke** (2–3 sentences):
<explanation>

**Likely root cause**:
<one line>

**Suggested fix**:
<one concrete action — code change, config, or investigation step>
```

**Why this shape:**
- **Role + tone** ("2am debugger") anchors verbosity to real usage.
- **Structured evidence sections** let the LLM know what's missing vs. what's absent.
- **Fixed response format** lets me `.attach()` the markdown into the Playwright report cleanly.

---

## Flaky-classifier prompt (runtime — Task 3 B)

See `src/ai/prompts/flaky-classifier.ts` — kept in code because it's *called* every CI run,
not just at generation time. Uses `generateObject` + zod schema to guarantee the shape:

```ts
{
  category: "real_bug" | "env_issue" | "flaky",
  confidence: number (0..1),
  reasoning: string,
  suggestedAction: string
}
```

**Why structured over free-form:** regex-parsing LLM JSON is a well-known bug source. Schema-first
means downstream code can trust the shape without defensive parsing.

---

## Self-healing-locator prompt (runtime — bonus)

See `src/ai/prompts/self-healing.ts`. Key design choice: enforced *preference order*
(role > testid > label > placeholder > text > css) so the LLM doesn't reach for brittle
nth-child CSS selectors when a semantic one is available.
