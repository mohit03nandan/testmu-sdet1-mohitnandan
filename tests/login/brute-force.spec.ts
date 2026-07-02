import { test, expect } from '../../src/fixtures/index.js';
import { LoginPage } from '../../src/pages/LoginPage.js';

/**
 * SauceDemo doesn't implement real brute-force lockout, so this test *documents*
 * the expected behavior in a form we'd flip to `test()` once the backend supports it.
 * Kept as `test.fixme` so the intent is captured and the ticket lives in the suite.
 *
 * Interview talking point: tests are documentation — an `fixme` here signals "we know
 * this is a gap, here's the spec we'd verify". Better than silently missing coverage.
 */
test.fixme('Login — brute-force lockout after 5 failed attempts', async ({ page }) => {
  const login = new LoginPage(page);
  await login.goto();

  for (let i = 0; i < 5; i++) {
    await login.login('standard_user', `wrong_${i}`);
  }
  await expect(login.errorBanner).toContainText(/temporarily locked/i);

  // A subsequent correct-password attempt should still fail while locked.
  await login.login('standard_user', 'secret_sauce');
  await expect(page).not.toHaveURL(/inventory/);
});
