import type { ModelPricing, WorkloadTask } from "@/lib/pricing";

export type QualityRequirement =
  | "frontier"
  | "good-enough"
  | "cheapest-that-works";

export interface Workload {
  id: string;
  name: string;
  modelId: string;

  taskType: WorkloadTask;
  qualityRequirement: QualityRequirement;

  monthlyRequests: number;
  avgInputTokens: number;
  avgOutputTokens: number;

  // Percentage represented as a decimal from 0 to 1.
  repeatedInputShare: number;
  batchEligibleShare: number;
}

export interface CostBreakdown {
  modelId: string;
  monthlyInputTokens: number;
  monthlyOutputTokens: number;
  inputCost: number;
  outputCost: number;
  totalCost: number;
}

export interface CostCalculationInput {
  workload: Workload;
  model: ModelPricing;
}

export interface CachingBreakdown {
  baselineInputCost: number;
  cachedReadCost: number;
  cacheWriteCost: number;
  optimizedInputCost: number;
  baselineTotalCost: number;
  optimizedTotalCost: number;
  monthlyCachedTokens: number;
  monthlyCacheWriteTokens: number;
  monthlySavings: number;
}



export interface ModelAllocation {
  modelId: string;
  trafficShare: number;
}

export interface OptimizationConfig {
  allocations: ModelAllocation[];
  enableCaching: boolean;
  enableBatching: boolean;
  cacheWriteTokensPerMonth: Record<string, number>;
  committedCapacityEligibleShare: number;
  cacheDisabledModelIds?: string[];
}

export interface OptimizationContribution {
  modelDowngradeSavings: number;
  routingSavings: number;
  cachingSavings: number;
  batchingSavings: number;
  committedCapacitySavings: number;
}

export interface OptimizationResult {
  baselineCost: number;
  costAfterModelSelection: number;
  costAfterRouting: number;
  costAfterCaching: number;
  costAfterBatching: number;
  costAfterDiscount: number;
  optimizedCost: number;
  monthlySavings: number;
  annualSavings: number;
  savingsPercentage: number;
  contributions: OptimizationContribution;
}
