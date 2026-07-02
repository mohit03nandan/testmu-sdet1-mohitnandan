# Per-module notes — Task 2

Short honest write-ups of what went wrong on the first LLM pass and what I changed.

---

## Login

**What didn't work first time:** The v1 prompt returned generic Given/When/Then scenarios that
all boiled down to "user logs in" — no security cases, no XSS, no lockout, and no consistent
observable-outcome per scenario ("the user is logged in" is not testable).

**What I changed:** Added numbered coverage requirements including the *security* ones (locked
user reveals no state, XSS is escaped). Also anchored session expiry to "assume JWT TTL 15min"
so the LLM stopped asking "what session mechanism?" and produced a testable spec.

**What's still weak:** The generated Gherkin doesn't parameterize XSS payloads. A better v4
would use `Scenario Outline` + `Examples` for injection payloads. Kept as-is for time.

**Observed on the last live run:** even with "Return only the Gherkin file, no prose" in the
prompt, Claude wrapped output in ```` ```gherkin ```` fences. This is a real prompt-engineering
quirk — LLMs treat "no prose" but often think of fences as *not prose*. Fix in a v4 would be
an explicit `Your response must start with the word "Feature:" and contain no other syntax`.

---

## Dashboard

**What didn't work first time:** LLM invented a fictional revenue-charts dashboard from thin air,
then wrote scenarios asserting on charts that don't exist. Also used inconsistent vocabulary
("widget" vs "card" vs "tile") which makes downstream selector mapping brittle.

**What I changed:** Forced the vocabulary via the prompt ("widgets"), added concrete
thresholds (3 seconds, 375px) and named roles ("admin"/"viewer"). Also demanded empty and
error states — most candidates skip these entirely.

**What's still weak:** The permission-visibility test in the actual suite proxies "role" via
SauceDemo's `problem_user` (which renders broken images). A real dashboard would need RBAC
fixtures — noted in README's "what I'd build next".

---

## REST API

**What didn't work first time:** JSON structure varied wildly across generations — `status` vs
`expected_status` vs `response.status`. Not machine-parseable.

**What I changed:** Gave the LLM the target JSON schema *literally* in the prompt, with enum
values. Output is now zod-validatable in one line, no repair logic needed.

**What's still weak:** The generated JSON is *specs*, not runnable tests. Turning specs into
Playwright test files is a downstream generator step (planned for the "what's next" backlog).
