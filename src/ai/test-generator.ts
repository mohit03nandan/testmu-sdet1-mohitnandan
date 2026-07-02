/**
 * Test-case generator — invoked by scripts/generate-tests.ts.
 *
 * Not part of the runtime test flow. Runs during development, produces Gherkin/JSON
 * artifacts under generated/. The rationale for keeping this out of the test lifecycle:
 * we want the *generated cases* under version control, not the *generator's output for
 * this run*, which would create noisy diffs and non-deterministic test suites.
 */
import { getAIClient } from './client.js';
import {
  GENERATOR_SYSTEM,
  LOGIN_PROMPT,
  DASHBOARD_PROMPT,
  API_PROMPT,
} from './prompts/test-generator.js';

export async function generateLoginCases(): Promise<string> {
  return getAIClient().text(GENERATOR_SYSTEM, LOGIN_PROMPT);
}

export async function generateDashboardCases(): Promise<string> {
  return getAIClient().text(GENERATOR_SYSTEM, DASHBOARD_PROMPT);
}

export async function generateApiCases(): Promise<string> {
  return getAIClient().text(GENERATOR_SYSTEM, API_PROMPT);
}
