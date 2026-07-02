/**
 * Flaky Test Classifier — Task 3 Option B.
 *
 * Runs POST-execution against Playwright's JSON reporter output. For each failure,
 * asks the LLM to bucket it as `real_bug | env_issue | flaky` with confidence.
 *
 * Structured output via `generateObject` + zod schema — parsing free-form JSON is
 * a well-known failure mode of LLM-in-the-loop systems. Zod validates the shape at
 * the boundary, so downstream code can trust it.
 */
import { z } from 'zod';
import { getAIClient } from './client.js';
import { CLASSIFIER_SYSTEM, buildClassifierPrompt } from './prompts/flaky-classifier.js';

export const ClassificationSchema = z.object({
  category: z.enum(['real_bug', 'env_issue', 'flaky']),
  confidence: z.number().min(0).max(1),
  reasoning: z.string(),
  suggestedAction: z.string(),
});

export const ClassificationBatchSchema = z.object({
  classifications: z.array(ClassificationSchema),
});

export type Classification = z.infer<typeof ClassificationSchema>;

export interface FailureRecord {
  testTitle: string;
  errorMessage: string;
  duration: number;
  retries: number;
  passedOnRetry: boolean;
}

export async function classifyFailures(failures: FailureRecord[]): Promise<Classification[]> {
  if (failures.length === 0) return [];
  const client = getAIClient();
  const result = await client.object(
    CLASSIFIER_SYSTEM,
    buildClassifierPrompt(failures),
    ClassificationBatchSchema,
  );
  return result.classifications;
}
