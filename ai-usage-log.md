# AI Usage Log

> The assessment says: *"We're not checking if you used AI. We're checking how well you used it."*
> Below is a candid table of every AI tool I reached for, what for, and what I kept vs. threw away.

---

## Tool-by-tool

### Claude Code (Anthropic — Opus 4.7, 1M context)

**Primary IDE/agent.** Used it for everything. Ran locally with a `plan mode → execute` workflow.

| Task | What it produced | Kept | Discarded |
|---|---|---|---|
| Read both PDFs (JD + assignment) and identify the "top 1%" signals | A tiered plan that separates *checklist* items from *JD-signal* items (self-healing agent, CI, Docker, design patterns) | Plan structure + priority ordering | Original plan had 4 Page Objects — I trimmed to 2 for scope |
| Draft the directory layout with justification per folder | Full folder tree with an inline "why this is here" | 100% of the tree | — |
| Write Page Objects (BasePage + LoginPage + InventoryPage) | Full TypeScript with type-safe locators | ~95% as-generated | Rewrote `healingLocator` — the first draft always healed silently, I changed it to opt-in |
| Write fixtures (`ai.fixture.ts`, `auth.fixture.ts`) | Auto-fixture pattern with `TestInfo.attach()` | Full | — |
| Write Failure Explainer + Classifier + Self-Healing agent | Three separate files, ~500 LoC combined | ~90% | The classifier initially returned per-failure single-object calls; I batched into one call with an array schema |
| Draft `playwright.config.ts` | Retries, reporters, projects | 95% | Removed a webkit project — assessment doesn't need three browsers |
| Draft GitHub Actions CI YAML | Full workflow with secrets + artifact upload | 100% | — |
| Draft `Dockerfile` | Playwright base image, non-root user | 100% | — |
| Iterate the Task 2 generator prompts v1 → v3 | Three drafts per module, honest "what didn't work" notes | Final v3 + iteration history | v2 drafts kept as documentation, not code |
| Write this AI-usage log | Table structure + prompts to fill it in | Structure | — |

### Claude Sonnet 4.6 (via Anthropic API — runtime)

**Runtime LLM in the framework.** Called from three code paths:

| Where | Prompt template | Output shape |
|---|---|---|
| `src/ai/failure-explainer.ts` | `FAILURE_EXPLAINER_SYSTEM` + failure context | Free-form markdown (3-section format) |
| `src/ai/flaky-classifier.ts` | `CLASSIFIER_SYSTEM` + batched failures | zod-validated JSON array |
| `src/ai/self-healing-locator.ts` | `HEALING_SYSTEM` + DOM snippet | zod-validated array of {kind, value} strategies |
| `src/ai/test-generator.ts` | `LOGIN_PROMPT`, `DASHBOARD_PROMPT`, `API_PROMPT` | Gherkin / JSON |

### Groq (Llama 3.3 70B — fallback provider)

Wired as an alternate strategy in `client.ts`. Used it in dev as a fast sanity-check — same prompts,
runs in ~1s. Kept as the "if Anthropic is down at demo time" fallback. Not used at runtime unless
you set `AI_PROVIDER=groq`.

### Vercel AI SDK (`ai` + `@ai-sdk/anthropic` + `@ai-sdk/groq`)

Not a "tool" I prompted, but a design choice worth calling out: I used `generateObject` +
zod schemas for anything where I needed structured output (classifier, healer). Free-form
`generateText` only for user-facing markdown (failure explanations). This is the single biggest
reliability upgrade over "prompt-and-parse".

---

## What I learned iterating (and would tell a junior)

1. **Structured output is the multiplier.** The moment I moved the classifier from `generateText` +
   regex JSON parsing to `generateObject` + zod, an entire class of "the LLM added a preamble" bugs
   vanished. Reach for it whenever the output has a shape.
2. **Concrete beats abstract in prompts.** "Cover edge cases" gets you nothing. "Cover the case
   where a locked-out user's error must not reveal user existence" gets you a security-aware test.
3. **Cache the LLM output.** The self-healing locator caches its winner. First run pays for the
   LLM call; every subsequent run is free and deterministic. This flips "AI is expensive" into
   "AI is a one-time cost per stable test".
4. **Never blanket-heal.** Silently-shifting locators mask UI regressions. Healing must be opt-in
   per method, with logging, or you'll ship a test suite that lies to you.
5. **The failure explainer needs *evidence*, not narrative.** Sending "the test failed" gets you
   generic answers. Sending DOM + console + network + stack gets you specific ones. Feed the LLM
   what a human debugger would look at.

---

## Real debugging story from this project

The first CI run went red. Two API tests timed out against `httpbin.org` — same tests
that passed locally in 15s. Classic "works on my machine, breaks in CI" moment.

Root cause: httpbin.org intermittently blocks cloud data-center IPs, including GitHub-hosted
Actions runners. Well-documented issue but not something I would have hit without a
real CI run.

Fix:
1. Swap `httpbin.org` → `httpbingo.org` (Go rewrite by the same author, same API surface,
   drop-in replacement, stable from GH runners). Verified with a quick `curl` from CLI.
2. Raise per-request timeout to 20s to survive cold starts.
3. Add `continue-on-error: true` on the AI-classifier step and make the script exit 0
   on LLM unavailability — the AI classification is *additive*, not blocking. Tests
   already ran; a missing key shouldn't turn the whole build red.
4. Rerun. Green.

**Interview takeaway:** the JD asks for "no-touch CI/CD" and "Root Cause Mastery". This
was a small-but-real incident that showed both — I didn't just paper over it with retries,
I found the root cause, replaced the flaky dependency, and hardened the pipeline so a
future LLM outage can't take down the suite.

## Tools I explicitly did NOT use (and why)

- **GitHub Copilot** — I use Claude Code for the same purpose and running two AI assistants would
  double the review overhead without doubling the output quality.
- **ChatGPT (web UI)** — no reproducibility. If a prompt worked, I want it in `prompts.md` and
  in code. Web-UI conversations get lost.
- **Cursor** — same reasoning as Copilot. Claude Code covers the workflow.
