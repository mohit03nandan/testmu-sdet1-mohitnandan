#!/usr/bin/env tsx
/**
 * Task 2 automation — runs each generator prompt through the LLM and writes
 * the output under `generated/`.
 *
 * Usage:
 *   npm run generate                # generates all three modules
 *   npm run generate -- login       # generates just the login gherkin
 */
import 'dotenv/config';
import { mkdirSync, writeFileSync } from 'node:fs';
import { generateLoginCases, generateDashboardCases, generateApiCases } from '../src/ai/test-generator.js';
import { log } from '../src/utils/logger.js';

const targets = process.argv.slice(2);
const runAll = targets.length === 0;

mkdirSync('generated', { recursive: true });

async function run(name: string, filename: string, fn: () => Promise<string>) {
  if (!runAll && !targets.includes(name)) return;
  log.ai(`Generating ${name}...`);
  const started = Date.now();
  const out = await fn();
  writeFileSync(`generated/${filename}`, out);
  log.ok(`Wrote generated/${filename} in ${Date.now() - started}ms (${out.length} chars)`);
}

async function main() {
  await run('login',     'login.feature',     generateLoginCases);
  await run('dashboard', 'dashboard.feature', generateDashboardCases);
  await run('api',       'api.json',          generateApiCases);
  log.ok('Done. Inspect generated/ and commit anything you want to keep.');
}

main().catch(err => {
  log.err(String(err));
  process.exit(1);
});
