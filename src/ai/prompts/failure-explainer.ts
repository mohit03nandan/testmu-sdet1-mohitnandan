// Prompt template for the failure explainer.
// Kept as a typed const (not a string in a random file) so it can be:
//   - imported and reused,
//   - versioned in git,
//   - unit-tested by asserting substring presence.

export const FAILURE_EXPLAINER_SYSTEM = `You are a senior SDET reviewing a failed end-to-end test.
Your job: explain what likely broke in plain English and propose one concrete fix.
Be terse — a debugging engineer will read this at 2am.
Never speculate wildly. If the evidence is thin, say "Not enough signal — inspect X".`;

export function buildFailurePrompt(input: {
  testTitle: string;
  errorMessage: string;
  errorStack?: string;
  domSnippet?: string;
  consoleErrors?: string[];
  networkFailures?: string[];
}): string {
  const parts = [
    `## Test\n${input.testTitle}`,
    `## Error\n\`\`\`\n${input.errorMessage}\n\`\`\``,
  ];
  if (input.errorStack) parts.push(`## Stack (top 10 lines)\n\`\`\`\n${input.errorStack.split('\n').slice(0, 10).join('\n')}\n\`\`\``);
  if (input.consoleErrors?.length) parts.push(`## Browser console errors\n${input.consoleErrors.slice(0, 5).map(e => `- ${e}`).join('\n')}`);
  if (input.networkFailures?.length) parts.push(`## Failed network requests\n${input.networkFailures.slice(0, 5).map(e => `- ${e}`).join('\n')}`);
  if (input.domSnippet) parts.push(`## DOM (trimmed)\n\`\`\`html\n${input.domSnippet.slice(0, 4000)}\n\`\`\``);

  parts.push(`## Task
Respond in this exact format:

**What broke** (2–3 sentences):
<explanation>

**Likely root cause**:
<one line>

**Suggested fix**:
<one concrete action — code change, config, or investigation step>`);
  return parts.join('\n\n');
}
