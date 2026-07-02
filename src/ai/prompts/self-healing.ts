// Prompt for asking the LLM to propose alternate selectors when a locator fails.

export const HEALING_SYSTEM = `You are an expert Playwright automation engineer.
When given a DOM snippet and a failing selector, propose alternate selectors that likely
target the same element the original author intended.

Prefer, in order:
  1. getByRole with an accessible name
  2. getByTestId
  3. getByLabel or getByPlaceholder
  4. getByText (exact when possible)
  5. CSS selectors as last resort

Never invent attributes that don't appear in the provided DOM.
Return strictly valid JSON. Do not add prose.`;

export function buildHealingPrompt(input: { failedSelector: string; domSnippet: string }): string {
  return `The following Playwright selector failed to find an element:

\`\`\`
${input.failedSelector}
\`\`\`

Here is the current DOM (trimmed):

\`\`\`html
${input.domSnippet.slice(0, 6000)}
\`\`\`

Propose up to 3 alternate Playwright locator strategies most likely to succeed.`;
}
