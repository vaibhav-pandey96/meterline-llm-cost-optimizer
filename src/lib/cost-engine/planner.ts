import type { ModelPricing } from "@/lib/pricing";

import type {
  Workload,
  OptimizationConfig,
  OptimizationResult,
  ModelAllocation,
} from "./types";

import {
  getModelRecommendations,
  type ModelRecommendation,
} from "./recommendations";

import { calculateOptimizedCost } from "./optimization";

const ROUTING_SHARE = 0.3;
const MINUTES_PER_MONTH = 30 * 24 * 60;

export interface OptimizationPlan {
  strategy: "retain" | "replace" | "route";
  recommendations: ModelRecommendation[];
  config: OptimizationConfig;
  result: OptimizationResult;
  assumptions: string[];
}

export function createOptimizationPlan(
  workload: Workload,
  catalogue: ModelPricing[],
  committedCapacityEligibleShare = 0,
  asOf = new Date().toISOString().slice(0, 10),
): OptimizationPlan {
  const originalModel = catalogue.find(
    (model) =>
      model.id === workload.modelId &&
      model.active,
  );

  if (!originalModel) {
    throw new Error("Current model not found");
  }

  const recommendations = getModelRecommendations(
    workload,
    catalogue,
    asOf,
  );

  const scenarios: {
    strategy: OptimizationPlan["strategy"];
    allocations: ModelAllocation[];
  }[] = [
    {
      strategy: "retain",
      allocations: [
        {
          modelId: originalModel.id,
          trafficShare: 1,
        },
      ],
    },
  ];

  for (const recommendation of recommendations) {
    // Scenario 1: Replace the current model completely.
    scenarios.push({
      strategy: "replace",
      allocations: [
        {
          modelId: recommendation.modelId,
          trafficShare: 1,
        },
      ],
    });

    // Scenario 2: Route easier requests to a cheaper model.
    scenarios.push({
      strategy: "route",
      allocations: [
        {
          modelId: originalModel.id,
          trafficShare: 1 - ROUTING_SHARE,
        },
        {
          modelId: recommendation.modelId,
          trafficShare: ROUTING_SHARE,
        },
      ],
    });
  }

  let bestPlan: OptimizationPlan | undefined;

  for (const scenario of scenarios) {
    for (const enableBatching of [false, true]) {
      for (const enableCaching of [false, true]) {
        const cacheWriteTokensPerMonth: Record<
          string,
          number
        > = {};

        const cacheDisabledModelIds: string[] = [];

        if (enableCaching) {
          for (const allocation of scenario.allocations) {
            const model = catalogue.find(
              (item) => item.id === allocation.modelId,
            );

            const cache = model?.cache;

            const prefixTokens =
              workload.avgInputTokens *
              workload.repeatedInputShare;

            if (
              !model ||
              !cache ||
              !cache.writeTtlMinutes ||
              cache.writeTtlMinutes <= 0 ||
              prefixTokens <= 0 ||
              prefixTokens < (cache.minPrefixTokens ?? 0) ||
              cache.storagePerMillionTokensPerHour !== undefined
            ) {
              cacheDisabledModelIds.push(
                allocation.modelId,
              );

              continue;
            }

            const batchShare =
              enableBatching &&
              model.batch.supported &&
              (model.batch.completionWindowHours ?? 24) <= 24
                ? workload.batchEligibleShare
                : 0;

            const regularRequests =
              workload.monthlyRequests *
              allocation.trafficShare *
              (1 - batchShare);

            const cacheableTokens =
              regularRequests * prefixTokens;

            const refreshCount = Math.ceil(
              MINUTES_PER_MONTH /
              cache.writeTtlMinutes,
            );

            cacheWriteTokensPerMonth[model.id] =
              Math.min(
                cacheableTokens,
                refreshCount * prefixTokens,
              );
          }
        }

        const config: OptimizationConfig = {
          allocations: scenario.allocations,
          enableCaching,
          enableBatching,
          cacheWriteTokensPerMonth,
          cacheDisabledModelIds,
          committedCapacityEligibleShare,
        };

        const result = calculateOptimizedCost(
          workload,
          originalModel,
          catalogue,
          config,
        );

        const assumptions: string[] = [
          "Model recommendations are based on task-specific quality tiers.",
          "Actual model quality should be validated against production workloads.",
          "Caching and batching apply to separate portions of traffic.",
        ];

        if (scenario.strategy === "route") {
          assumptions.push(
            "Assumes 30% of requests are simple enough for a cheaper model, while 70% remain on the current model.",
          );
        }

        if (enableCaching) {
          assumptions.push(
            "Cache costs assume one reusable prefix per model and periodic refreshes over a 30-day month.",
          );
        }

        if (enableBatching) {
          assumptions.push(
            "Batch-eligible requests can tolerate up to 24 hours of processing delay.",
          );
        }

        if (committedCapacityEligibleShare > 0) {
          assumptions.push(
            "Meterline committed capacity assumes a flat 20% discount on eligible spend.",
          );
        }

        if (
          !bestPlan ||
          result.optimizedCost <
            bestPlan.result.optimizedCost - 1e-9
        ) {
          bestPlan = {
            strategy: scenario.strategy,
            recommendations,
            config,
            result,
            assumptions,
          };
        }
      }
    }
  }

  if (!bestPlan) {
    throw new Error("Unable to create optimization plan");
  }

  return bestPlan;
}