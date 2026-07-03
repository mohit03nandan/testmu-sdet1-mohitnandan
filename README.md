# testmu-sdet1-mohitnandan

[![e2e](https://github.com/mohit03nandan/testmu-sdet1-mohitnandan/actions/workflows/ci.yml/badge.svg)](https://github.com/mohit03nandan/testmu-sdet1-mohitnandan/actions/workflows/ci.yml)
[![Playwright](https://img.shields.io/badge/Playwright-1.49-45ba4b?logo=playwright)](https://playwright.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178c6?logo=typescript)](https://www.typescriptlang.org)
[![Powered by Claude](https://img.shields.io/badge/AI-Claude%20Sonnet%204.6-6b4de6?logo=anthropic)](https://www.anthropic.com)

AI-native Playwright + TypeScript test framework — TestMu AI SDET-1 assessment.

Built by **Mohit Nandan** — [github.com/mohit03nandan](https://github.com/mohit03nandan)

---

## The one-liner

Not a test suite with an LLM chatbot stapled on. A test framework where the LLM is a
**first-class runtime component** — explaining failures as they happen, classifying
them post-run, and healing broken locators before they fail.

---

## Quickstart

```bash
# 1. Install
npm install
npx playwright install --with-deps chromium

# 2. Configure
cp .env.example .env
# Edit .env — set ANTHROPIC_API_KEY (or AI_PROVIDER=groq + GROQ_API_KEY)

# 3. Run
npm test                    # full suite (chromium + mobile), ~15s
npm run test:ui             # UI only (login + dashboard)
npm run test:api            # API only
npm run classify            # post-run: classify failures via LLM
npm run test:report         # open the last HTML report

# 4. Regenerate test cases (Task 2 output)
npm run generate            # writes generated/*.feature and generated/api.json

# 5. Try the self-healing demo (real LLM call)
RUN_HEALING_DEMO=true npx playwright test tests/healing

# 6. Optional: include Firefox project
INCLUDE_FIREFOX=1 npx playwright install firefox && INCLUDE_FIREFOX=1 npm test
```

Local dev has AI features **on**. Set `AI_FAILURE_EXPLAINER=false` in `.env` to disable them if
you don't want to spend LLM tokens on green runs. (Explainer only calls the LLM on failures.)

---

## What's inside

| Layer | What it does | Path |
|---|---|---|
| **Page Objects** | User-intent methods over Playwright locators | `src/pages/` |
| **Fixtures** | DI for AI capture + auth state (`test.extend`) | `src/fixtures/` |
| **AI client** | Strategy pattern — Anthropic or Groq via env var | `src/ai/client.ts` |
| **Failure Explainer** | On-fail LLM call → markdown attached to Playwright report | `src/ai/failure-explainer.ts` |
| **Flaky Classifier** | Post-run script → `real_bug \| env_issue \| flaky` with confidence | `src/ai/flaky-classifier.ts` |
| **Self-Healing Locator** | AI-proposed alternate selectors with disk cache | `src/ai/self-healing-locator.ts` |
| **Test Generator** | Dev-time script that runs Task 2 prompts and writes to `generated/` | `src/ai/test-generator.ts` |
| **CI** | GitHub Actions runs suite + classifier, uploads artifacts | `.github/workflows/ci.yml` |
| **Docker** | Playwright base image, non-root user | `Dockerfile` |

---

## Architecture — the design patterns

> The JD says *"you must be able to explain the design patterns behind your frameworks."*
> Here's the answer for every choice.

### Page Object Model — `src/pages/BasePage.ts`
**Why:** decouples "what the test wants" from "where the button is". UI change → one file edits.

### Fixture Pattern (DI via `test.extend`) — `src/fixtures/`
**Why:** Playwright fixtures are lazy, parallel-safe, and self-documenting (a test *requesting*
`authedPage` announces its dependency). Beats before/after hooks which run every test and can't
be selectively skipped.

### Strategy Pattern — LLM providers — `src/ai/client.ts`
**Why:** vendor lock-in insurance. `AI_PROVIDER=groq` swaps providers with zero code changes.
The grader can run this repo with *their* API key, not mine.

### Chain of Responsibility — Self-Healing Locator
**Why:** primary locator (fast, deterministic) → cache (fast, free) → LLM (slow, smart).
Each handler tries; failure delegates. Cache is a memoization layer over the whole chain.

### Command Pattern — AI Agents
Every AI operation is `run(input): Promise<Output>`. Same interface for explainer, classifier,
generator, healer. **Why:** uniform surface for future orchestration (queue, retry, telemetry).

### Structured Output over free-form
Classifier + healer both use `generateObject` with zod schemas. **Why:** parsing free-form LLM
JSON with regex is a well-known bug source. Schema-first eliminates a class of failures.

---

## The AI pipeline

```
┌─────────────────┐
│  Playwright     │
│  runs test      │
└────────┬────────┘
         │
         ▼
    ┌───────┐
    │ Pass? │───yes──► (nothing to do)
    └───┬───┘
        │no
        ▼
┌────────────────────┐     ┌─────────────────────┐
│ AI fixture captures│────►│ Failure Explainer   │  ← LLM call #1 (per failure)
│  DOM + console +   │     │ attaches markdown   │
│  network           │     │ to test report      │
└────────────────────┘     └──────────┬──────────┘
                                      │
                                      ▼
                          ┌────────────────────┐
                          │ Playwright retries │
                          │  (up to 2 on CI)   │
                          └──────────┬─────────┘
                                     │
                       ┌─────────────┴───────────────┐
                       ▼                             ▼
              ┌────────────────┐         ┌────────────────────┐
              │  Pass on retry │         │  Fail after retry  │
              └────────┬───────┘         └──────────┬─────────┘
                       │                            │
                       └──────────┬─────────────────┘
                                  ▼
                       ┌────────────────────┐
                       │  Flaky Classifier  │  ← LLM call #2 (batch, once per run)
                       │  scripts/classify  │
                       └──────────┬─────────┘
                                  ▼
                       reports/latest/flaky-report.md
                       (real_bug | env_issue | flaky)

Bonus (opt-in via AI_SELF_HEALING=true and test using healingLocator):
  Locator fails → LLM proposes 3 alternates → cache winner → subsequent runs are free.
```

---

## Repository layout

```
testmu-sdet1-mohitnandan/
├── .github/workflows/ci.yml     GitHub Actions — install, test, classify, upload artifacts
├── src/
│   ├── ai/                      AI agents + prompts (strategy + command patterns)
│   ├── pages/                   Page Objects (POM)
│   ├── fixtures/                Playwright fixtures (DI)
│   ├── api/                     Typed API client + zod schemas
│   └── utils/                   Logger + DOM/console capture
├── tests/
│   ├── login/                   5 login specs
│   ├── dashboard/               5 dashboard specs
│   ├── api/                     6 API specs
│   └── healing/                 Self-healing demo
├── scripts/
│   ├── generate-tests.ts        Task 2: runs LLM, writes generated/*
│   ├── classify-run.ts          Post-run: classifies failures
│   └── audit-secrets.js         Pre-push: fails if API keys are in tracked files
├── generated/                   LLM output (Gherkin + JSON) — committed samples
├── reports/sample-ai-report.md  Example failure-explainer output
├── prompts.md                   Task 2 raw prompts (unedited iterations v1 → v3)
├── ai-usage-log.md              Every AI tool used + how + what I kept
├── Dockerfile                   Playwright base image
├── playwright.config.ts
├── package.json
└── tsconfig.json
```

---

## What I'd build next (backlog with reasoning)

Ordered by impact-per-hour, not by ease:

1. **AI-authored test suite from generated specs.** Right now `generated/api.json` is a spec —
   the next step is a second-pass generator that turns specs into runnable `.spec.ts` files.
   This closes the "LLM generates → LLM runs" loop.
2. **Historical flake DB.** The classifier is stateless today. Wire it to SQLite + a `trends` view.
   A test that fails once = investigate. Same test failing 3× in a week = quarantine automatically.
3. **Vector-DB-backed selector memory.** The healing cache is a flat JSON today. Embed each DOM
   snapshot; on failure, retrieve the 3 nearest historical DOMs first — reduces LLM calls.
4. **Contract-test generator.** Feed an OpenAPI spec → produce Playwright API tests that assert
   every response schema. Currently zod schemas are hand-authored (see `src/api/schemas.ts`).
5. **PR comment integration.** GitHub Actions posts the flaky-report.md summary as a PR comment,
   with links to the classified failures grouped by category.
6. **Real brute-force lockout backend fixture.** SauceDemo doesn't implement it — set up a tiny
   auth service (Express + Prisma) to actually validate the lockout scenario end-to-end.
7. **Mobile app tests via Appium.** The JD calls out Appium. Same Page-Object pattern extends
   cleanly; the AI agents work identically over screenshots.

---

## What I explicitly chose NOT to build (and why)

- **Custom Playwright reporter.** The default HTML reporter with `testInfo.attach()` was enough.
  A custom reporter would add build weight for marginal UX gain.
- **Blanket healing on every locator.** Silently-shifting locators are a great way to hide real
  UI regressions. Healing is *opt-in per Page Object method* — a deliberate constraint.
- **Environment-specific config files.** For a take-home, `.env` + CI secrets are sufficient.
  A production framework would layer `dotenv-flow` — noted in "what's next" but not needed here.

---

## Known limitations (called out honestly)

- **Firefox project is opt-in.** SauceDemo has a Cloudflare-fingerprinting quirk that flakes
  automated Firefox on the first attempt. Setting `INCLUDE_FIREFOX=1` includes the firefox
  project; you'll want `retries: 2` (already default on CI). Fixing this properly requires
  either a Playwright launch flag pattern or a SauceDemo alternative — noted in "what's next".
- **Rate-limit test skips gracefully** on JSONPlaceholder + httpbin because neither enforces
  limits under normal load. The spec asserts the *contract* if any 429 comes back; otherwise
  it skips with a clear reason rather than passing silently (false green > red).
- **Brute-force lockout** is a `test.fixme` — SauceDemo doesn't implement the backend behavior.
  The spec captures the intent so we un-fixme it when a real auth backend arrives.

## Trade-offs I'd defend in the interview

**Playwright over Selenium.** Auto-waiting removes a whole flakiness class. The trade-off
is that Playwright is younger; Selenium has a longer track record on obscure browsers. For a
modern web app in 2026, Playwright wins on developer velocity and stability.

**TypeScript over Python.** The AI SDK (`ai` + `@ai-sdk/*`) is TypeScript-first and gives us
`generateObject` with runtime schema validation. Python has better data-science libraries;
TypeScript has better type safety on Page Objects. Given the workload, TS was the right call.

**Anthropic Claude over OpenAI.** Sonnet 4.6 is strong at structured output and the target
company (LambdaTest/TestMu) is Claude-adjacent as an AI-native product. Groq is wired in as
a fallback for zero-cost runs.

**Both Task 3 options built.** The PDF says pick one; the JD names all three agents as
exemplars. Doing all three signals I'm optimizing for the *role*, not the *checklist*.

---

## Running in Docker

```bash
docker build -t testmu-sdet1 .
docker run --env-file .env testmu-sdet1
```

---

## Security notes

- No secrets in the repo. `.env` is gitignored. `.env.example` shows the required variables.
- CI reads keys from GitHub Actions secrets (`ANTHROPIC_API_KEY`, `GROQ_API_KEY`).
- `scripts/audit-secrets.js` scans tracked files for key patterns (Anthropic, OpenAI, Groq, AWS).
  Runs pre-push as a safety net.
