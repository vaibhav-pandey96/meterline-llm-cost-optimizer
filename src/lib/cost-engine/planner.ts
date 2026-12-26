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
const ASSUMED_CACHE_HIT_SHARE = 0.5;

export interface RoutingAlternative {
  modelId: string;
  allocations: ModelAllocation[];
  result: OptimizationResult;
}

export interface OptimizationPlan {
  strategy: "retain" | "replace" | "route";
  recommendations: ModelRecommendation[];
  config: OptimizationConfig;
  result: OptimizationResult;
  assumptions: string[];

  routingAlternative: RoutingAlternative | null;
  meterlineResult: OptimizationResult;
}

type CandidatePlan = Omit<
  OptimizationPlan,
  "routingAlternative" | "meterlineResult"
>;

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

  // Routing candidates must be smaller economy-tier models
  // that also satisfy the workload's quality requirements.
  const routingRecommendations = getModelRecommendations(
    workload,
    catalogue.filter(
      (model) =>
        model.id === originalModel.id ||
        model.tier === "economy",
    ),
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

  // Scenario 1: Replace the current model completely.
  for (const recommendation of recommendations) {
    scenarios.push({
      strategy: "replace",
      allocations: [
        {
          modelId: recommendation.modelId,
          trafficShare: 1,
        },
      ],
    });
  }

  let routingAlternative: RoutingAlternative | null = null;

  // Scenario 2: Route simple requests to an economy model.
  for (const recommendation of routingRecommendations) {
    const allocations: ModelAllocation[] = [
      {
        modelId: originalModel.id,
        trafficShare: 1 - ROUTING_SHARE,
      },
      {
        modelId: recommendation.modelId,
        trafficShare: ROUTING_SHARE,
      },
    ];

    scenarios.push({
      strategy: "route",
      allocations,
    });

    // Calculate standalone routing savings without
    // including caching, batching or committed capacity.
    const routingResult = calculateOptimizedCost(
      workload,
      originalModel,
      catalogue,
      {
        allocations,
        enableCaching: false,
        enableBatching: false,
        cacheWriteTokensPerMonth: {},
        committedCapacityEligibleShare: 0,
      },
    );

    if (
      !routingAlternative ||
      routingResult.optimizedCost <
        routingAlternative.result.optimizedCost
    ) {
      routingAlternative = {
        modelId: recommendation.modelId,
        allocations,
        result: routingResult,
      };
    }
  }

  let bestPlan: CandidatePlan | undefined;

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

            const inputTokens =
              workload.monthlyRequests *
              allocation.trafficShare *
              workload.avgInputTokens;

            const cacheableTokens =
              inputTokens *
              (1 - batchShare) *
              workload.repeatedInputShare;

            if (cacheableTokens <= 0) {
              cacheDisabledModelIds.push(model.id);
              continue;
            }

            // Models with a documented cache TTL.
            if (
              cache.writeTtlMinutes !== undefined &&
              Number.isFinite(cache.writeTtlMinutes) &&
              cache.writeTtlMinutes > 0
            ) {
              const refreshCount = Math.ceil(
                MINUTES_PER_MONTH /
                  cache.writeTtlMinutes,
              );

              cacheWriteTokensPerMonth[model.id] =
                Math.min(
                  cacheableTokens,
                  refreshCount * prefixTokens,
                );

              continue;
            }

            // Automatic or implicit caching without a
            // documented TTL or separate write charge.
            const supportsEstimatedAutomaticCaching =
              cache.writeInputPerMillion === undefined &&
              (
                model.provider === "deepseek" ||
                model.provider === "mistral" ||
                model.provider === "google"
              );

            if (supportsEstimatedAutomaticCaching) {
              // Non-hit tokens are charged at the normal
              // input price by the existing cost engine.
              cacheWriteTokensPerMonth[model.id] =
                cacheableTokens *
                (1 - ASSUMED_CACHE_HIT_SHARE);

              continue;
            }

            cacheDisabledModelIds.push(model.id);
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
          "Model selection and routing are applied before caching and batching.",
          "Caching and batching apply to separate portions of traffic to avoid double-counting.",
        ];

        if (routingAlternative) {
          assumptions.push(
            "The routing alternative assumes 30% of requests are simple enough for an eligible economy model, while 70% remain on the current model. This is an illustrative starting split, not a measured traffic distribution.",
          );
        }

        if (enableCaching) {
          assumptions.push(
            "TTL-based caching assumes one reusable prefix per model and periodic refreshes over a 30-day month.",
          );

          assumptions.push(
            "Applicable automatic caching without a documented TTL assumes a 50% hit rate on eligible repeated input tokens.",
          );

          assumptions.push(
            "Actual cache hit rates depend on request patterns, prompt consistency and provider behaviour.",
          );

          assumptions.push(
            "Storage-priced caches are excluded because cache storage duration is not collected.",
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

  // Calculate Meterline's additional discount separately
  // under the assumption that all remaining spend qualifies.
  const meterlineResult = calculateOptimizedCost(
    workload,
    originalModel,
    catalogue,
    {
      ...bestPlan.config,
      committedCapacityEligibleShare: 1,
    },
  );

  return {
    ...bestPlan,
    routingAlternative,
    meterlineResult,
    assumptions: [
      ...bestPlan.assumptions,
      "The separate Meterline estimate assumes a flat 20% discount on all remaining optimized spend.",
    ],
  };
}