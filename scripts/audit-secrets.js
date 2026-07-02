#!/usr/bin/env node
// Pre-commit / pre-push guardrail: scan the repo for accidentally committed keys.
// Runs against tracked files only. Any hit fails with exit code 1.

import { execSync } from 'node:child_process';

const PATTERNS = [
  { name: 'Anthropic', re: /sk-ant-api\d{2}-[A-Za-z0-9_-]{20,}/ },
  { name: 'OpenAI',    re: /sk-proj-[A-Za-z0-9_-]{20,}/ },
  { name: 'OpenAI classic', re: /sk-[A-Za-z0-9]{40,}/ },
  { name: 'Groq',      re: /gsk_[A-Za-z0-9]{20,}/ },
  { name: 'AWS access key', re: /AKIA[0-9A-Z]{16}/ },
  { name: 'Generic long token', re: /(api[_-]?key|secret)['"\s:=]+[A-Za-z0-9_-]{32,}/i },
];

const files = execSync('git ls-files', { encoding: 'utf-8' })
  .split('\n')
  .filter(Boolean)
  .filter(f => !f.startsWith('.env.example') && !f.endsWith('audit-secrets.js'));

let leaks = 0;
for (const file of files) {
  let content;
  try { content = execSync(`git show HEAD:${file} 2>/dev/null || cat "${file}"`, { encoding: 'utf-8' }); }
  catch { continue; }
  for (const { name, re } of PATTERNS) {
    const m = content.match(re);
    if (m) {
      console.error(`[LEAK] ${name} key in ${file}: ${m[0].slice(0, 20)}...`);
      leaks++;
    }
  }
}

if (leaks > 0) {
  console.error(`\n${leaks} potential secret(s) found. Rotate and remove before pushing.`);
  process.exit(1);
} else {
  console.log('No secrets detected in tracked files.');
}
