# Sample AI Failure Report

_This is a curated example of what the Failure Explainer produces when a test fails.
The real one is generated live at test-run time and attached to the Playwright HTML report.
Kept in the repo so reviewers can see the output shape without needing to run the suite._

---

**Test:** Login — locked-out user is blocked with a distinct error
**Generated:** 2026-07-02T14:37:11.482Z
**Model:** anthropic/claude-sonnet-4-6

---

**What broke** (2–3 sentences):
The test expected the error banner to be visible and contain the phrase "locked out",
but the assertion timed out after 5000ms because the banner element was not found on
the page. The screenshot shows the login form with no error message displayed, and the
URL remained on `/`, which suggests the form submission did not complete (rather than
completing and reaching a state where a different error rendered).

**Likely root cause**:
The login button click did not trigger a form submission — probably because the
`data-test="login-button"` attribute changed to `data-testid="login-button"` in a recent
commit, so the click landed on a stale locator that no longer resolves.

**Suggested fix**:
Update `src/pages/LoginPage.ts:19` to use `page.getByTestId('login-button')` (which handles
both `data-test` and `data-testid`), then re-run. If the click succeeds and the banner
still doesn't appear, the second-order investigation is on the API response — capture
the POST /login payload from the trace to confirm the server returned the 401.

---

## Raw error
```
TimeoutError: locator.textContent: Timeout 5000ms exceeded.
Call log:
  - waiting for locator('[data-test="error"]') to be visible
    - locator resolved to <no such element>
```
