import type {
  CostBreakdown,
  CostCalculationInput,
  CachingBreakdown
} from "./types";

const TOKENS_PER_MILLION = 1_000_000;

export function calculateBaselineCost({
  workload,
  model,
}: CostCalculationInput): CostBreakdown {
  const monthlyInputTokens =
    workload.monthlyRequests * workload.avgInputTokens;

  const monthlyOutputTokens =
    workload.monthlyRequests * workload.avgOutputTokens;

  const inputCost =
    (monthlyInputTokens / TOKENS_PER_MILLION) *
    model.rates.inputPerMillion;

  const outputCost =
    (monthlyOutputTokens / TOKENS_PER_MILLION) *
    model.rates.outputPerMillion;

  const totalCost = inputCost + outputCost;

  return {
    modelId: model.id,
    monthlyInputTokens,
    monthlyOutputTokens,
    inputCost,
    outputCost,
    totalCost,
  };
}


export function calculatePromptCachingCost({
  workload,
  model,
  cacheWriteTokensPerMonth,
}: CostCalculationInput & {
  cacheWriteTokensPerMonth: number;
}): CachingBreakdown {
  if (!model.cache) {
    throw new Error(`Caching is not supported for ${model.name}`);
  }

  if (
    workload.repeatedInputShare < 0 ||
    workload.repeatedInputShare > 1
  ) {
    throw new Error("Repeated input share must be between 0 and 1");
  }

  if (
    !Number.isFinite(cacheWriteTokensPerMonth) ||
    cacheWriteTokensPerMonth < 0
  ) {
    throw new Error("Cache write tokens must be a non-negative number");
  }

  const baseline = calculateBaselineCost({ workload, model });

  const monthlyCachedTokens =
    baseline.monthlyInputTokens * workload.repeatedInputShare;

  const cachedReadCost =
    (monthlyCachedTokens / TOKENS_PER_MILLION) *
    model.cache.readInputPerMillion;

  const cacheWriteCost =
    (cacheWriteTokensPerMonth / TOKENS_PER_MILLION) *
    (model.cache.writeInputPerMillion ??
      model.rates.inputPerMillion);

  const optimizedInputCost =
    baseline.inputCost -
    (monthlyCachedTokens / TOKENS_PER_MILLION) *
      model.rates.inputPerMillion +
    cachedReadCost +
    cacheWriteCost;

  const optimizedTotalCost =
    optimizedInputCost + baseline.outputCost;

  return {
    baselineInputCost: baseline.inputCost,
    cachedReadCost,
    cacheWriteCost,
    optimizedInputCost,
    baselineTotalCost: baseline.totalCost,
    optimizedTotalCost,
    monthlyCachedTokens,
    monthlyCacheWriteTokens: cacheWriteTokensPerMonth,
    monthlySavings: baseline.totalCost - optimizedTotalCost,
  };
}
