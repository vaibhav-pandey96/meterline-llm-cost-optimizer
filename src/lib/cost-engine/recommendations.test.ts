import { describe, expect, it } from "vitest";
import { getModelRecommendations } from "./recommendations";
import type { ModelPricing, ModelTier } from "@/lib/pricing";
import type { Workload } from "./types";

const AS_OF = "2026-12-23";

function createModel(
  id: string,
  tier: ModelTier,
  inputPrice: number,
  outputPrice: number,
): ModelPricing {
  return {
    id,
    name: id,
    provider: "openai",
    tier,

    rates: {
      inputPerMillion: inputPrice,
      outputPerMillion: outputPrice,
    },

    batch: {
      supported: false,
    },

    supportedTasks: ["chat"],

    taskQuality: {
      chat: {
        tier,
        reason: "Test-specific quality evidence.",
        sourceUrl: "https://example.com/benchmark",
      },
    },

    sourceUrl: "https://example.com/pricing",
    lastVerified: AS_OF,
    active: true,
  };
}

const originalModel = createModel(
  "original-model", "frontier", 8, 40
);

const frontierModel = createModel(
  "frontier-model", "frontier", 4, 20
);

const balancedModel = createModel(
  "balanced-model", "balanced", 2, 10
);

const economyModel = createModel(
  "economy-model", "economy", 0.1, 0.5
);

const catalogue = [
  originalModel,
  frontierModel,
  balancedModel,
  economyModel,
];

const workload: Workload = {
  id: "workload-1",
  name: "Customer Support",
  modelId: "original-model",
  taskType: "chat",
  qualityRequirement: "cheapest-that-works",
  monthlyRequests: 100_000,
  avgInputTokens: 1000,
  avgOutputTokens: 500,
  repeatedInputShare: 0.3,
  batchEligibleShare: 0.4,
};

describe("getModelRecommendations", () => {
  it("sorts recommendations by lowest monthly cost", () => {
    const result = getModelRecommendations(
      workload,
      catalogue,
      AS_OF,
    );

    expect(result.map((model) => model.modelId)).toEqual([
      "economy-model",
      "balanced-model",
      "frontier-model",
    ]);
  });

  it("returns at most three recommendations", () => {
    const additionalModel = createModel(
      "another-model", "economy", 0.2, 0.6
    );

    const result = getModelRecommendations(
      workload,
      [...catalogue, additionalModel],
      AS_OF,
    );

    expect(result).toHaveLength(3);
  });

  it("allows only frontier alternatives for frontier workloads", () => {
    const result = getModelRecommendations(
      {
        ...workload,
        qualityRequirement: "frontier",
      },
      catalogue,
      AS_OF,
    );

    expect(result).toHaveLength(1);
    expect(result[0].modelId).toBe("frontier-model");
  });

  it("excludes economy models for good-enough workloads", () => {
    const result = getModelRecommendations(
      {
        ...workload,
        qualityRequirement: "good-enough",
      },
      catalogue,
      AS_OF,
    );

    expect(result.map((model) => model.modelId)).toEqual([
      "balanced-model",
      "frontier-model",
    ]);
  });

  it("excludes models that do not support the task", () => {
    const unsupportedModel: ModelPricing = {
      ...economyModel,
      supportedTasks: ["summarization"],
    };

    const result = getModelRecommendations(
      workload,
      [originalModel, unsupportedModel],
      AS_OF,
    );

    expect(result).toHaveLength(0);
  });

  it("excludes inactive models", () => {
    const inactiveModel = {
      ...economyModel,
      active: false,
    };

    const result = getModelRecommendations(
      workload,
      [originalModel, inactiveModel],
      AS_OF,
    );

    expect(result).toHaveLength(0);
  });

  it("excludes models without task-specific quality evidence", () => {
    const unverifiedModel = {
      ...economyModel,
      taskQuality: undefined,
    };

    const result = getModelRecommendations(
      workload,
      [originalModel, unverifiedModel],
      AS_OF,
    );

    expect(result).toHaveLength(0);
  });

  it("excludes models outside supported pricing conditions", () => {
    const restrictedModel: ModelPricing = {
      ...economyModel,
      pricingConditions: {
        maxInputTokensAtListedRate: 500,
      },
    };

    const result = getModelRecommendations(
      workload,
      [originalModel, restrictedModel],
      AS_OF,
    );

    expect(result).toHaveLength(0);
  });

  it("excludes models with expired pricing", () => {
    const expiredModel: ModelPricing = {
      ...economyModel,
      pricingConditions: {
        validThrough: "2026-12-22",
      },
    };

    const result = getModelRecommendations(
      workload,
      [originalModel, expiredModel],
      AS_OF,
    );

    expect(result).toHaveLength(0);
  });

  it("calculates recommendation savings correctly", () => {
    const result = getModelRecommendations(
      workload,
      catalogue,
      AS_OF,
    );

    const cheapest = result[0];

    expect(cheapest.monthlyCost).toBe(35);
    expect(cheapest.monthlySavings).toBe(2765);
    expect(cheapest.annualSavings).toBe(33180);
    expect(cheapest.savingsPercentage).toBeCloseTo(98.75);
  });
});
