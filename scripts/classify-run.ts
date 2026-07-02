#!/usr/bin/env tsx
/**
 * Post-run flaky classifier — Task 3 Option B.
 *
 * Reads Playwright's JSON reporter output at `test-results/results.json`, extracts every
 * failure with its retry history, batches them to the LLM via a zod-schema-enforced call,
 * and writes a human-readable markdown report to `reports/latest/flaky-report.md`.
 *
 * This is intentionally a POST-RUN script, not a Playwright reporter plugin. Two reasons:
 *   1. Keeps LLM cost off the hot path — tests run at full speed, classifier runs once.
 *   2. Can be re-run against a saved results.json without re-running the test suite,
 *      which is useful when iterating on prompts.
 */
import 'dotenv/config';
import { readFileSync, mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { classifyFailures, type FailureRecord, type Classification } from '../src/ai/flaky-classifier.js';
import { log } from '../src/utils/logger.js';

const REPORT_PATH = 'test-results/results.json';
const OUT_DIR = 'reports/latest';

interface PWTest {
  title: string;
  results: Array<{
    status: string;
    error?: { message?: string; stack?: string };
    duration: number;
    retry: number;
  }>;
}

interface PWSuite {
  title: string;
  suites?: PWSuite[];
  specs?: Array<{ title: string; tests: PWTest[] }>;
}

interface PWReport {
  suites: PWSuite[];
  stats?: { duration: number };
}

function flattenSpecs(suites: PWSuite[]): Array<{ title: string; tests: PWTest[] }> {
  const specs: Array<{ title: string; tests: PWTest[] }> = [];
  const walk = (s: PWSuite, prefix: string) => {
    const path = prefix ? `${prefix} > ${s.title}` : s.title;
    (s.specs ?? []).forEach(sp => specs.push({ title: `${path} > ${sp.title}`, tests: sp.tests }));
    (s.suites ?? []).forEach(sub => walk(sub, path));
  };
  suites.forEach(s => walk(s, ''));
  return specs;
}

function extractFailures(report: PWReport): FailureRecord[] {
  const failures: FailureRecord[] = [];
  for (const spec of flattenSpecs(report.suites)) {
    for (const t of spec.tests) {
      const attempts = t.results ?? [];
      const finalStatus = attempts[attempts.length - 1]?.status;
      if (finalStatus !== 'failed' && finalStatus !== 'timedOut') continue;
      const passedOnRetry = attempts.some(r => r.status === 'passed');
      const lastFailed = [...attempts].reverse().find(r => r.status !== 'passed') ?? attempts[0];
      failures.push({
        testTitle: spec.title,
        errorMessage: lastFailed.error?.message ?? 'Unknown error',
        duration: lastFailed.duration,
        retries: (lastFailed.retry ?? 0),
        passedOnRetry,
      });
    }
  }
  return failures;
}

function renderReport(failures: FailureRecord[], classifications: Classification[]): string {
  const rows = failures.map((f, i) => {
    const c = classifications[i];
    return `### ${i + 1}. ${f.testTitle}

- **Category:** \`${c.category}\` (confidence: ${(c.confidence * 100).toFixed(0)}%)
- **Retries:** ${f.retries} — ${f.passedOnRetry ? '⚠️  Passed on retry' : '❌ Never passed'}
- **Reasoning:** ${c.reasoning}
- **Suggested action:** ${c.suggestedAction}
- **Error:**
  \`\`\`
  ${f.errorMessage.slice(0, 400).replace(/\n/g, '\n  ')}
  \`\`\`
`;
  }).join('\n');

  const bucketCounts = classifications.reduce<Record<string, number>>((acc, c) => {
    acc[c.category] = (acc[c.category] ?? 0) + 1;
    return acc;
  }, {});

  return `# Flaky Test Classification Report

Generated: ${new Date().toISOString()}
Total failures: ${failures.length}

## Summary
- 🐛 Real bugs: ${bucketCounts.real_bug ?? 0}
- 🌐 Environment issues: ${bucketCounts.env_issue ?? 0}
- 🎲 Flaky tests: ${bucketCounts.flaky ?? 0}

---

${rows}
`;
}

async function main() {
  if (!existsSync(REPORT_PATH)) {
    log.warn(`No ${REPORT_PATH} found — nothing to classify. (Run \`npm test\` first.)`);
    return;
  }
  const report = JSON.parse(readFileSync(REPORT_PATH, 'utf-8')) as PWReport;
  const failures = extractFailures(report);

  mkdirSync(OUT_DIR, { recursive: true });

  if (failures.length === 0) {
    const md = `# Flaky Test Classification Report\n\nAll tests passed. Nothing to classify.\n\nGenerated: ${new Date().toISOString()}\n`;
    writeFileSync(`${OUT_DIR}/flaky-report.md`, md);
    log.ok('No failures — clean run report written.');
    return;
  }

  log.ai(`Classifying ${failures.length} failure(s) via LLM...`);
  const classifications = await classifyFailures(failures);
  const md = renderReport(failures, classifications);
  writeFileSync(`${OUT_DIR}/flaky-report.md`, md);
  log.ok(`Wrote ${OUT_DIR}/flaky-report.md`);
}

main().catch(err => {
  // AI unavailability should NOT fail the CI job — tests already ran, we just couldn't classify.
  // We still surface the error and write a stub report so the artifact upload has something.
  log.err(`Classifier failed: ${err}`);
  try {
    mkdirSync(OUT_DIR, { recursive: true });
    writeFileSync(`${OUT_DIR}/flaky-report.md`,
      `# Flaky Test Classification Report\n\n_Classifier could not run: ${String(err)}_\n\n` +
      `Verify \`ANTHROPIC_API_KEY\` (or \`GROQ_API_KEY\` + \`AI_PROVIDER=groq\`) is set as a secret.\n`);
  } catch { /* best effort */ }
  process.exit(0);
});
