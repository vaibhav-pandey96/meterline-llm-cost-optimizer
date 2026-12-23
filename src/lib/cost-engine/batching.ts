import type { ModelPricing } from "@/lib/pricing";
import type { Workload } from "./types";

export interface BatchingBreakdown {
  baselineCost: number;
  standardCost: number;
  batchCost: number;
  optimizedCost: number;
  eligibleRequests: number;
  monthlySavings: number;
}

export function calculateBatchingCost(
  workload: Workload,
  model: ModelPricing,
): BatchingBreakdown {
  if (!model.batch.supported) {
    throw new Error(`Batch processing is not supported for ${model.name}`);
  }

  const share = workload.batchEligibleShare;

  if (!Number.isFinite(share) || share < 0 || share > 1) {
    throw new Error("Batch eligible share must be between 0 and 1");
  }

  const eligibleRequests = workload.monthlyRequests * share;
  const standardRequests = workload.monthlyRequests - eligibleRequests;

  const standardInputCost =
    (standardRequests * workload.avgInputTokens / 1_000_000) *
    model.rates.inputPerMillion;

  const standardOutputCost =
    (standardRequests * workload.avgOutputTokens / 1_000_000) *
    model.rates.outputPerMillion;

  const batchInputCost =
    (eligibleRequests * workload.avgInputTokens / 1_000_000) *
    model.rates.inputPerMillion *
    (model.batch.inputMultiplier ?? 1);

  const batchOutputCost =
    (eligibleRequests * workload.avgOutputTokens / 1_000_000) *
    model.rates.outputPerMillion *
    (model.batch.outputMultiplier ?? 1);

  const standardCost = standardInputCost + standardOutputCost;
  const batchCost = batchInputCost + batchOutputCost;
  const optimizedCost = standardCost + batchCost;

  const baselineCost =
    ((workload.monthlyRequests * workload.avgInputTokens) / 1_000_000) *
      model.rates.inputPerMillion +
    ((workload.monthlyRequests * workload.avgOutputTokens) / 1_000_000) *
      model.rates.outputPerMillion;

  return {
    baselineCost,
    standardCost,
    batchCost,
    optimizedCost,
    eligibleRequests,
    monthlySavings: baselineCost - optimizedCost,
  };
}
