import type {
  ModelPricing,
  ModelTier,
  Provider,
} from "@/lib/pricing";

import type { Workload, QualityRequirement } from "./types";
import { calculateBaselineCost } from "./calculations";

const TIER_RANK: Record<ModelTier, number> = {
  frontier: 3,
  balanced: 2,
  economy: 1,
};

const REQUIRED_QUALITY: Record<QualityRequirement, number> = {
  frontier: 3,
  "good-enough": 2,
  "cheapest-that-works": 1,
};

export interface ModelRecommendation {
  modelId: string;
  modelName: string;
  provider: Provider;
  qualityTier: ModelTier;

  monthlyCost: number;
  monthlySavings: number;
  annualSavings: number;
  savingsPercentage: number;

  reason: string;
  qualitySourceUrl: string;
}

function isPricingApplicable(
  model: ModelPricing,
  workload: Workload,
  asOf: string,
): boolean {
  const conditions = model.pricingConditions;

  if (
    conditions?.validThrough &&
    asOf > conditions.validThrough
  ) {
    return false;
  }

  if (
    conditions?.maxInputTokensAtListedRate !== undefined &&
    workload.avgInputTokens >
      conditions.maxInputTokensAtListedRate
  ) {
    return false;
  }

  if (
    model.contextWindow !== undefined &&
    workload.avgInputTokens + workload.avgOutputTokens >
      model.contextWindow
  ) {
    return false;
  }

  if (
    model.maxOutputTokens !== undefined &&
    workload.avgOutputTokens > model.maxOutputTokens
  ) {
    return false;
  }

  return true;
}

export function getModelRecommendations(
  workload: Workload,
  catalogue: ModelPricing[],
  asOf: string,
): ModelRecommendation[] {
  const originalModel = catalogue.find(
    (model) => model.id === workload.modelId && model.active,
  );

  if (!originalModel) {
    throw new Error("Current model not found in pricing catalogue");
  }

  if (!isPricingApplicable(originalModel, workload, asOf)) {
    throw new Error(
      "Current workload is outside the supported pricing conditions",
    );
  }

  const baseline = calculateBaselineCost({
    workload,
    model: originalModel,
  });

  if (baseline.totalCost === 0) {
    return [];
  }

  const recommendations: ModelRecommendation[] = [];

  for (const model of catalogue) {
    // Skip the original model and inactive models.
    if (!model.active || model.id === originalModel.id) {
      continue;
    }

    // Check task compatibility.
    if (!model.supportedTasks.includes(workload.taskType)) {
      continue;
    }

    // Check pricing conditions and context capacity.
    if (!isPricingApplicable(model, workload, asOf)) {
      continue;
    }

    // Require task-specific quality evidence.
    const taskQuality = model.taskQuality?.[workload.taskType];

    if (!taskQuality) {
      continue;
    }

    const requiredRank =
      REQUIRED_QUALITY[workload.qualityRequirement];

    if (TIER_RANK[taskQuality.tier] < requiredRank) {
      continue;
    }

    const alternative = calculateBaselineCost({
      workload,
      model,
    });

    const monthlySavings =
      baseline.totalCost - alternative.totalCost;

    // Only recommend models that reduce costs.
    if (monthlySavings <= 0) {
      continue;
    }

    recommendations.push({
      modelId: model.id,
      modelName: model.name,
      provider: model.provider,
      qualityTier: taskQuality.tier,

      monthlyCost: alternative.totalCost,
      monthlySavings,
      annualSavings: monthlySavings * 12,

      savingsPercentage:
        (monthlySavings / baseline.totalCost) * 100,

      reason: taskQuality.reason,
      qualitySourceUrl: taskQuality.sourceUrl,
    });
  }

  return recommendations
    .sort(
      (a, b) =>
        a.monthlyCost - b.monthlyCost ||
        a.modelId.localeCompare(b.modelId),
    )
    .slice(0, 3);
}
