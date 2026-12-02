
export type AIUsageFeature =
  | 'ai_question'
  | 'material_generation'
  | 'answer_evaluation';

type FeatureStats = {
  requests: number;
  successes: number;
  failures: number;
  rateLimited: number;
};

const createFeatureStats = (): FeatureStats => ({
  requests: 0,
  successes: 0,
  failures: 0,
  rateLimited: 0,
});

const features: Record<AIUsageFeature, FeatureStats> = {
  ai_question: createFeatureStats(),
  material_generation: createFeatureStats(),
  answer_evaluation: createFeatureStats(),
};

const startedAt = new Date().toISOString();

let totalRequests = 0;
let successfulRequests = 0;
let failedRequests = 0;
let rateLimitedRequests = 0;

export function recordGeminiAttempt(feature: AIUsageFeature): void {
  totalRequests += 1;
  features[feature].requests += 1;
}

export function recordGeminiSuccess(feature: AIUsageFeature): void {
  successfulRequests += 1;
  features[feature].successes += 1;
}

export function recordGeminiFailure(feature: AIUsageFeature): void {
  failedRequests += 1;
  features[feature].failures += 1;
}

export function recordRateLimitRejection(
  feature: AIUsageFeature
): void {
  rateLimitedRequests += 1;
  features[feature].rateLimited += 1;
}

export function getUsageStats() {
  return {
    startedAt,
    totalRequests,
    successfulRequests,
    failedRequests,
    rateLimitedRequests,
    byFeature: {
      ai_question: { ...features.ai_question },
      material_generation: { ...features.material_generation },
      answer_evaluation: { ...features.answer_evaluation },
    },
  };
}
