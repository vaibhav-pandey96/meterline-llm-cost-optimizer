import type { ModelPricing } from "@/lib/pricing";
import type { Workload } from "./types";

export interface RoutingBreakdown {
  primaryModelId: string;
  secondaryModelId: string;
  primaryTrafficShare: number;
  secondaryTrafficShare: number;
  primaryCost: number;
  secondaryCost: number;
  baselineCost: number;
  optimizedCost: number;
  monthlySavings: number;
}

interface RoutingInput {
  workload: Workload;
  primaryModel: ModelPricing;
  secondaryModel: ModelPricing;
  secondaryTrafficShare: number;
}

export function calculateRoutingCost({
  workload,
  primaryModel,
  secondaryModel,
  secondaryTrafficShare,
}: RoutingInput): RoutingBreakdown {
  if (
    !Number.isFinite(secondaryTrafficShare) ||
    secondaryTrafficShare < 0 ||
    secondaryTrafficShare > 1
  ) {
    throw new Error("Secondary traffic share must be between 0 and 1");
  }

  if (primaryModel.id === secondaryModel.id) {
    throw new Error("Routing requires two different models");
  }

  if (!primaryModel.supportedTasks.includes(workload.taskType)) {
    throw new Error(
      `${primaryModel.name} does not support ${workload.taskType}`
    );
  }

  if (!secondaryModel.supportedTasks.includes(workload.taskType)) {
    throw new Error(
      `${secondaryModel.name} does not support ${workload.taskType}`
    );
  }

  const primaryTrafficShare = 1 - secondaryTrafficShare;

  const inputTokens =
    workload.monthlyRequests * workload.avgInputTokens;

  const outputTokens =
    workload.monthlyRequests * workload.avgOutputTokens;

  const primaryInputCost =
    (inputTokens * primaryTrafficShare / 1_000_000) *
    primaryModel.rates.inputPerMillion;

  const primaryOutputCost =
    (outputTokens * primaryTrafficShare / 1_000_000) *
    primaryModel.rates.outputPerMillion;

  const secondaryInputCost =
    (inputTokens * secondaryTrafficShare / 1_000_000) *
    secondaryModel.rates.inputPerMillion;

  const secondaryOutputCost =
    (outputTokens * secondaryTrafficShare / 1_000_000) *
    secondaryModel.rates.outputPerMillion;

  const primaryCost = primaryInputCost + primaryOutputCost;
  const secondaryCost = secondaryInputCost + secondaryOutputCost;

  const optimizedCost = primaryCost + secondaryCost;

  const baselineCost =
    (inputTokens / 1_000_000) *
      primaryModel.rates.inputPerMillion +
    (outputTokens / 1_000_000) *
      primaryModel.rates.outputPerMillion;

  return {
    primaryModelId: primaryModel.id,
    secondaryModelId: secondaryModel.id,
    primaryTrafficShare,
    secondaryTrafficShare,
    primaryCost,
    secondaryCost,
    baselineCost,
    optimizedCost,
    monthlySavings: baselineCost - optimizedCost,
  };
}
