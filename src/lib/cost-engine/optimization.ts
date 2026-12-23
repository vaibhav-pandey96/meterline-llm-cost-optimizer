import type { ModelPricing } from "@/lib/pricing";
import type {
  Workload,
  OptimizationConfig,
  OptimizationResult,
} from "./types";

const TOKENS_PER_MILLION = 1_000_000;

interface ModelCostResult {
  baselineCost: number;
  cachingSavings: number;
  batchingSavings: number;
}

function calculateModelCost(
  workload: Workload,
  model: ModelPricing,
  trafficShare: number,
  config: OptimizationConfig,
): ModelCostResult {
  const requests = workload.monthlyRequests * trafficShare;

  const inputTokens = requests * workload.avgInputTokens;
  const outputTokens = requests * workload.avgOutputTokens;

  const baselineInputCost =
    (inputTokens / TOKENS_PER_MILLION) *
    model.rates.inputPerMillion;

  const baselineOutputCost =
    (outputTokens / TOKENS_PER_MILLION) *
    model.rates.outputPerMillion;

  const baselineCost = baselineInputCost + baselineOutputCost;

  const batchShare = config.enableBatching
    ? workload.batchEligibleShare
    : 0;

  const standardShare = 1 - batchShare;

  const standardInputTokens = inputTokens * standardShare;
  const standardOutputTokens = outputTokens * standardShare;

  const batchInputTokens = inputTokens * batchShare;
  const batchOutputTokens = outputTokens * batchShare;

  // Caching applies only to non-batch traffic in v1.
  let cachingSavings = 0;

  if (config.enableCaching && workload.repeatedInputShare > 0) {
    if (!model.cache) {
      // No cache support: retain standard input pricing.
      cachingSavings = 0;
    } else {
      const cacheableTokens =
        standardInputTokens * workload.repeatedInputShare;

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

      const cacheReadTokens = cacheableTokens - cacheWriteTokens;

      const standardCostForCacheableTokens =
        (cacheableTokens / TOKENS_PER_MILLION) *
        model.rates.inputPerMillion;

      const cacheReadCost =
        (cacheReadTokens / TOKENS_PER_MILLION) *
        model.cache.readInputPerMillion;

      const cacheWriteCost =
        (cacheWriteTokens / TOKENS_PER_MILLION) *
        (model.cache.writeInputPerMillion ??
          model.rates.inputPerMillion);

      cachingSavings =
        standardCostForCacheableTokens -
        cacheReadCost -
        cacheWriteCost;
    }
  }

  // Batch processing applies only to eligible requests.
  let batchingSavings = 0;

  if (batchShare > 0) {
    if (!model.batch.supported) {
      throw new Error(
        `Batch processing is not supported for ${model.name}`,
      );
    }

    const batchInputMultiplier =
      model.batch.inputMultiplier ?? 1;

    const batchOutputMultiplier =
      model.batch.outputMultiplier ?? 1;

    if (
      batchInputMultiplier < 0 ||
      batchOutputMultiplier < 0
    ) {
      throw new Error("Batch multipliers cannot be negative");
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

    batchingSavings = batchStandardCost - batchOptimizedCost;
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
  if (
    !Number.isFinite(workload.monthlyRequests) ||
    workload.monthlyRequests < 0
  ) {
    throw new Error("Monthly requests must be non-negative");
  }

  if (
    !Number.isFinite(workload.avgInputTokens) ||
    workload.avgInputTokens < 0 ||
    !Number.isFinite(workload.avgOutputTokens) ||
    workload.avgOutputTokens < 0
  ) {
    throw new Error("Average token counts must be non-negative");
  }

  if (originalModel.id !== workload.modelId) {
    throw new Error("Original model does not match workload modelId");
  }

  if (config.allocations.length === 0) {
    throw new Error("At least one model allocation is required");
  }

  const totalTrafficShare = config.allocations.reduce(
    (total, allocation) => total + allocation.trafficShare,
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
    throw new Error("Model allocation shares must total 1");
  }

  const selectedModels = config.allocations.map((allocation) => {
    const model = modelCatalogue.find(
      (item) => item.id === allocation.modelId,
    );

    if (!model || !model.active) {
      throw new Error(`Active model not found: ${allocation.modelId}`);
    }

    if (!model.supportedTasks.includes(workload.taskType)) {
      throw new Error(
        `${model.name} does not support ${workload.taskType}`,
      );
    }

    return { model, allocation };
  });

  // The first allocation is the primary selected model.
  const primaryModel = selectedModels[0].model;

  // Frontier workloads must not be routed to lower tiers.
  if (
    workload.qualityRequirement === "frontier" &&
    selectedModels.some(({ model }) => model.tier !== "frontier")
  ) {
    throw new Error(
      "Frontier quality requirement only permits frontier models",
    );
  }

  // Stage 1: original workload cost.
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

  // Stage 2: primary model selection.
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

  // Stage 3: traffic routing.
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

  // Stage 4: caching.
  const costAfterCaching = Math.max(
    0,
    costAfterRouting - cachingSavings,
  );

  // Stage 5: batching.
  const costAfterBatching = Math.max(
    0,
    costAfterCaching - batchingSavings,
  );

  // Stage 6: committed-capacity discount.
  const eligibleShare = config.committedCapacityEligibleShare;

  if (
    !Number.isFinite(eligibleShare) ||
    eligibleShare < 0 ||
    eligibleShare > 1
  ) {
    throw new Error(
      "Committed capacity eligible share must be between 0 and 1",
    );
  }

  const committedCapacitySavings =
    costAfterBatching * eligibleShare * 0.2;

  const costAfterDiscount =
    costAfterBatching - committedCapacitySavings;

  const optimizedCost = costAfterDiscount;

  const modelDowngradeSavings =
    baselineCost - costAfterModelSelection;

  const routingSavings =
    costAfterModelSelection - costAfterRouting;

  const monthlySavings = baselineCost - optimizedCost;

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
