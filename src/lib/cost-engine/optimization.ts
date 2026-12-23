import type { ModelPricing } from "@/lib/pricing";

import type {
  Workload,
  OptimizationConfig,
  OptimizationResult,
} from "./types";

const TOKENS_PER_MILLION = 1_000_000;
const COMMITTED_CAPACITY_DISCOUNT = 0.2;

interface ModelCostResult {
  baselineCost: number;
  cachingSavings: number;
  batchingSavings: number;
}

function validateShare(
  value: number,
  fieldName: string,
): void {
  if (
    !Number.isFinite(value) ||
    value < 0 ||
    value > 1
  ) {
    throw new Error(
      `${fieldName} must be between 0 and 1`,
    );
  }
}

function calculateModelCost(
  workload: Workload,
  model: ModelPricing,
  trafficShare: number,
  config: OptimizationConfig,
): ModelCostResult {
  const requests =
    workload.monthlyRequests * trafficShare;

  const inputTokens =
    requests * workload.avgInputTokens;

  const outputTokens =
    requests * workload.avgOutputTokens;

  const baselineInputCost =
    (inputTokens / TOKENS_PER_MILLION) *
    model.rates.inputPerMillion;

  const baselineOutputCost =
    (outputTokens / TOKENS_PER_MILLION) *
    model.rates.outputPerMillion;

  const baselineCost =
    baselineInputCost + baselineOutputCost;

  // Batch processing is allowed only when supported
  // and completed within the allowed 24-hour window.
  const batchShare =
    config.enableBatching &&
    model.batch.supported &&
    (model.batch.completionWindowHours ?? 24) <= 24
      ? workload.batchEligibleShare
      : 0;

  const standardShare = 1 - batchShare;

  const standardInputTokens =
    inputTokens * standardShare;

  const batchInputTokens =
    inputTokens * batchShare;

  const batchOutputTokens =
    outputTokens * batchShare;

  // Caching applies only to non-batch traffic.
  let cachingSavings = 0;

  if (
    config.enableCaching &&
    workload.repeatedInputShare > 0 &&
    model.cache &&
    !config.cacheDisabledModelIds?.includes(model.id) &&
    model.cache.storagePerMillionTokensPerHour === undefined &&
    workload.avgInputTokens * workload.repeatedInputShare >=
      (model.cache.minPrefixTokens ?? 0)
  ) {
    const cacheableTokens =
      standardInputTokens *
      workload.repeatedInputShare;

    const cacheWriteTokens =
      config.cacheWriteTokensPerMonth[model.id] ?? 0;

    if (
      !Number.isFinite(cacheWriteTokens) ||
      cacheWriteTokens < 0 ||
      cacheWriteTokens > cacheableTokens
    ) {
      throw new Error(
        `Invalid cache write volume for ${model.name}`,
      );
    }

    const cacheReadTokens =
      cacheableTokens - cacheWriteTokens;

    const standardCostForCacheableTokens =
      (cacheableTokens / TOKENS_PER_MILLION) *
      model.rates.inputPerMillion;

    const cacheReadCost =
      (cacheReadTokens / TOKENS_PER_MILLION) *
      model.cache.readInputPerMillion;

    const cacheWriteCost =
      (cacheWriteTokens / TOKENS_PER_MILLION) *
      (
        model.cache.writeInputPerMillion ??
        model.rates.inputPerMillion
      );

    cachingSavings =
      standardCostForCacheableTokens -
      cacheReadCost -
      cacheWriteCost;
  }

  // Batch processing applies only to eligible traffic.
  let batchingSavings = 0;

  if (batchShare > 0) {
    const batchInputMultiplier =
      model.batch.inputMultiplier ?? 1;

    const batchOutputMultiplier =
      model.batch.outputMultiplier ?? 1;

    if (
      !Number.isFinite(batchInputMultiplier) ||
      !Number.isFinite(batchOutputMultiplier) ||
      batchInputMultiplier < 0 ||
      batchOutputMultiplier < 0 ||
      batchInputMultiplier > 1 ||
      batchOutputMultiplier > 1
    ) {
      throw new Error(
        "Batch multipliers must be between 0 and 1",
      );
    }

    const batchStandardCost =
      (batchInputTokens / TOKENS_PER_MILLION) *
        model.rates.inputPerMillion +
      (batchOutputTokens / TOKENS_PER_MILLION) *
        model.rates.outputPerMillion;

    const batchOptimizedCost =
      (batchInputTokens / TOKENS_PER_MILLION) *
        model.rates.inputPerMillion *
        batchInputMultiplier +
      (batchOutputTokens / TOKENS_PER_MILLION) *
        model.rates.outputPerMillion *
        batchOutputMultiplier;

    batchingSavings =
      batchStandardCost - batchOptimizedCost;
  }

  return {
    baselineCost,
    cachingSavings,
    batchingSavings,
  };
}

export function calculateOptimizedCost(
  workload: Workload,
  originalModel: ModelPricing,
  modelCatalogue: ModelPricing[],
  config: OptimizationConfig,
): OptimizationResult {
  // Validate workload percentages.
  validateShare(
    workload.repeatedInputShare,
    "Repeated input share",
  );

  validateShare(
    workload.batchEligibleShare,
    "Batch eligible share",
  );

  validateShare(
    config.committedCapacityEligibleShare,
    "Committed capacity eligible share",
  );

  // Validate request volume.
  if (
    !Number.isFinite(workload.monthlyRequests) ||
    workload.monthlyRequests < 0
  ) {
    throw new Error(
      "Monthly requests must be non-negative",
    );
  }

  // Validate token counts.
  if (
    !Number.isFinite(workload.avgInputTokens) ||
    workload.avgInputTokens < 0 ||
    !Number.isFinite(workload.avgOutputTokens) ||
    workload.avgOutputTokens < 0
  ) {
    throw new Error(
      "Average token counts must be non-negative",
    );
  }

  // Validate the original model.
  if (originalModel.id !== workload.modelId) {
    throw new Error(
      "Original model does not match workload modelId",
    );
  }

  // Validate model allocations.
  if (config.allocations.length === 0) {
    throw new Error(
      "At least one model allocation is required",
    );
  }

  const allocatedModelIds = config.allocations.map(
    (allocation) => allocation.modelId,
  );

  if (
    new Set(allocatedModelIds).size !==
    allocatedModelIds.length
  ) {
    throw new Error(
      "Duplicate model allocations are not allowed",
    );
  }

  const totalTrafficShare = config.allocations.reduce(
    (total, allocation) =>
      total + allocation.trafficShare,
    0,
  );

  if (
    config.allocations.some(
      (allocation) =>
        !Number.isFinite(allocation.trafficShare) ||
        allocation.trafficShare < 0 ||
        allocation.trafficShare > 1,
    ) ||
    Math.abs(totalTrafficShare - 1) > 0.000001
  ) {
    throw new Error(
      "Model allocation shares must total 1",
    );
  }

  // Resolve allocated models from the catalogue.
  const selectedModels = config.allocations.map(
    (allocation) => {
      const model = modelCatalogue.find(
        (item) => item.id === allocation.modelId,
      );

      if (!model || !model.active) {
        throw new Error(
          `Active model not found: ${allocation.modelId}`,
        );
      }

      if (!model.supportedTasks.includes(workload.taskType)) {
        throw new Error(
          `${model.name} does not support ${workload.taskType}`,
        );
      }

      return {
        model,
        allocation,
      };
    },
  );

  // The first allocation represents the primary model.
  const primaryModel = selectedModels[0].model;

  // Preserve frontier quality requirements.
  // Prefer task-specific quality over general model tier.
  if (
    workload.qualityRequirement === "frontier" &&
    selectedModels.some(({ model }) => {
      const qualityTier =
        model.taskQuality?.[workload.taskType]?.tier ??
        model.tier;

      return qualityTier !== "frontier";
    })
  ) {
    throw new Error(
      "Frontier quality requirement only permits frontier models",
    );
  }

  // Stage 1: Original workload cost.
  const baselineCost = calculateModelCost(
    workload,
    originalModel,
    1,
    {
      ...config,
      enableCaching: false,
      enableBatching: false,
    },
  ).baselineCost;

  // Stage 2: Primary model selection.
  const costAfterModelSelection = calculateModelCost(
    workload,
    primaryModel,
    1,
    {
      ...config,
      enableCaching: false,
      enableBatching: false,
    },
  ).baselineCost;

  // Stage 3: Traffic routing.
  let routedBaselineCost = 0;
  let cachingSavings = 0;
  let batchingSavings = 0;

  for (const { model, allocation } of selectedModels) {
    const result = calculateModelCost(
      workload,
      model,
      allocation.trafficShare,
      config,
    );

    routedBaselineCost += result.baselineCost;
    cachingSavings += result.cachingSavings;
    batchingSavings += result.batchingSavings;
  }

  const costAfterRouting = routedBaselineCost;

  // Stage 4: Prompt caching.
  const costAfterCaching = Math.max(
    0,
    costAfterRouting - cachingSavings,
  );

  // Stage 5: Batch processing.
  const costAfterBatching = Math.max(
    0,
    costAfterCaching - batchingSavings,
  );

  // Stage 6: Committed-capacity discount.
  const committedCapacitySavings =
    costAfterBatching *
    config.committedCapacityEligibleShare *
    COMMITTED_CAPACITY_DISCOUNT;

  const costAfterDiscount =
    costAfterBatching - committedCapacitySavings;

  const optimizedCost = costAfterDiscount;

  // Calculate contribution of each optimization.
  const modelDowngradeSavings =
    baselineCost - costAfterModelSelection;

  const routingSavings =
    costAfterModelSelection - costAfterRouting;

  const monthlySavings =
    baselineCost - optimizedCost;

  return {
    baselineCost,
    costAfterModelSelection,
    costAfterRouting,
    costAfterCaching,
    costAfterBatching,
    costAfterDiscount,
    optimizedCost,
    monthlySavings,
    annualSavings: monthlySavings * 12,

    savingsPercentage:
      baselineCost > 0
        ? (monthlySavings / baselineCost) * 100
        : 0,

    contributions: {
      modelDowngradeSavings,
      routingSavings,
      cachingSavings,
      batchingSavings,
      committedCapacitySavings,
    },
  };
}