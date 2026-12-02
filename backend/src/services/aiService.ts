
import { GoogleGenAI } from '@google/genai';
import {
  recordGeminiAttempt,
  recordGeminiFailure,
  recordGeminiSuccess,
  type AIUsageFeature,
} from './usageTracker.js';

const sleep = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms));

function getErrorStatus(error: unknown): number {
  if (
    typeof error === 'object' &&
    error !== null &&
    'status' in error
  ) {
    return Number(error.status);
  }

  return 0;
}

export async function generateAIContent(
  prompt: string,
  feature: AIUsageFeature = 'material_generation'
): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is missing from the .env file.');
  }

  if (!prompt.trim()) {
    throw new Error('AI prompt cannot be empty.');
  }

  const ai = new GoogleGenAI({ apiKey });
  const maxAttempts = 2;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    recordGeminiAttempt(feature);

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        input: prompt,
      });

      const answer = interaction.output_text;

      if (!answer?.trim()) {
        throw new Error('Gemini returned an empty response.');
      }

      recordGeminiSuccess(feature);

      return answer.trim();
    } catch (error: unknown) {
      recordGeminiFailure(feature);

      const status = getErrorStatus(error);

      console.error(`Gemini API Error (attempt ${attempt}):`, error);

      if (status === 429) {
        throw error;
      }

      const retryable = [500, 502, 503, 504].includes(status);

      if (!retryable || attempt === maxAttempts) {
        throw error;
      }

      await sleep(attempt * 2000);
    }
  }

  throw new Error('AI content could not be generated.');
}
