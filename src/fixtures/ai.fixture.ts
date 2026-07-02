/**
 * AI fixture — wires the failure explainer into every test via `test.extend`.
 *
 * Fixture > global hook because:
 *   1. Parallel-safe: each worker gets its own instance.
 *   2. Lazy: the AI client is only constructed when a test actually needs it.
 *   3. Composable: other fixtures can depend on this one via the fixture chain.
 */
import { test as base, type Page, type TestInfo } from '@playwright/test';
import { explainFailure, attachExplanationToReport } from '../ai/failure-explainer.js';
import { attachConsoleAndNetworkCapture, captureDomSnippet } from '../utils/artifact.js';
import { log } from '../utils/logger.js';

type AICapture = {
  getConsoleErrors: () => string[];
  getNetworkFailures: () => string[];
};

export const aiTest = base.extend<{ aiCapture: AICapture }>({
  // Auto-fixture: activates on every test even without being explicitly requested.
  aiCapture: [async ({ page }, use, testInfo: TestInfo) => {
    const capture = attachConsoleAndNetworkCapture(page);
    await use(capture);

    if (testInfo.status === testInfo.expectedStatus) return; // pass — nothing to explain
    if (process.env.AI_FAILURE_EXPLAINER === 'false') return;

    const err = testInfo.error;
    if (!err) return;

    log.ai(`Test failed → invoking Failure Explainer for "${testInfo.title}"`);
    const domSnippet = await captureDomSnippet(page);
    const ctx = {
      testTitle: testInfo.title,
      errorMessage: err.message ?? 'Unknown error',
      errorStack: err.stack,
      domSnippet,
      consoleErrors: capture.getConsoleErrors(),
      networkFailures: capture.getNetworkFailures(),
    };
    const explanation = await explainFailure(ctx);
    // Same graceful handling for the attach step — never rethrow from a failure hook.
    try {
      await attachExplanationToReport(testInfo, explanation, ctx);
    } catch (err) {
      log.warn(`Could not attach AI explanation: ${(err as Error).message}`);
    }
  }, { auto: true }],
});
