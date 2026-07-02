/**
 * Provider-agnostic AI client — Strategy pattern.
 *
 * Why abstract at this layer:
 *  1. Vendor lock-in insurance. If Anthropic goes down mid-interview-demo, we swap providers
 *     with one env var change: AI_PROVIDER=groq.
 *  2. Cost/latency tuning per operation. Failure explanation wants quality (Claude), while
 *     bulk classification can use Groq's cheap-and-fast Llama 3.3.
 *  3. Testability. The interface makes it trivial to inject a fake for unit tests
 *     (we don't do that here — the assessment requires *real* API calls — but the seam is ready).
 *
 * Vercel AI SDK gives us `generateText` (free-form) and `generateObject` (zod-schema-enforced).
 * We prefer `generateObject` wherever the output shape matters — parsing free-form JSON with
 * regex is how prod bugs are born.
 */
import { anthropic } from '@ai-sdk/anthropic';
import { groq } from '@ai-sdk/groq';
import { generateObject, generateText, type LanguageModel } from 'ai';
import type { z } from 'zod';
import { log } from '../utils/logger.js';

export type ProviderName = 'anthropic' | 'groq';

export interface AIClient {
  provider: ProviderName;
  modelId: string;
  text(system: string, user: string): Promise<string>;
  object<S extends z.ZodType>(system: string, user: string, schema: S): Promise<z.infer<S>>;
}

function pickModel(): { provider: ProviderName; model: LanguageModel; modelId: string } {
  const provider = (process.env.AI_PROVIDER ?? 'anthropic') as ProviderName;
  if (provider === 'groq') {
    const modelId = process.env.GROQ_MODEL ?? 'llama-3.3-70b-versatile';
    if (!process.env.GROQ_API_KEY) throw new Error('GROQ_API_KEY missing. Set it in .env.');
    return { provider, model: groq(modelId), modelId };
  }
  const modelId = process.env.ANTHROPIC_MODEL ?? 'claude-sonnet-4-6';
  if (!process.env.ANTHROPIC_API_KEY) throw new Error('ANTHROPIC_API_KEY missing. Set it in .env.');
  return { provider: 'anthropic', model: anthropic(modelId), modelId };
}

let cached: AIClient | null = null;

export function getAIClient(): AIClient {
  if (cached) return cached;
  const { provider, model, modelId } = pickModel();
  log.ai(`Provider: ${provider} · Model: ${modelId}`);

  cached = {
    provider,
    modelId,
    async text(system, user) {
      const { text } = await generateText({
        model,
        system,
        prompt: user,
        temperature: 0.2,
        maxTokens: 1024,
      });
      return text;
    },
    async object(system, user, schema) {
      const { object } = await generateObject({
        model,
        system,
        prompt: user,
        schema,
        temperature: 0.1,
      });
      return object;
    },
  };
  return cached;
}

/**
 * Reset the cached client (used only in tests / when swapping providers mid-session).
 */
export function resetAIClient(): void {
  cached = null;
}
