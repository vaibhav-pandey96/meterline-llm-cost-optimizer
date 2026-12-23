
import { describe, expect, it } from "vitest";
import { calculateOptimizedCost } from "./optimization";
import type { Workload } from "./types";
import type { ModelPricing } from "@/lib/pricing";

const originalModel: ModelPricing = {
  id: "original-model",
  name: "Original Model",
  provider: "openai",
  tier: "frontier",
  rates: {
    inputPerMillion: 2,
    outputPerMillion: 10,
  },
  batch: {
    supported: true,
    inputMultiplier: 0.5,
    outputMultiplier: 0.5,
  },
  supportedTasks: ["chat"],
  sourceUrl: "https://example.com",
  lastVerified: "2026-12-23",
  active: true,
};

const cheaperModel: ModelPricing = {
  id: "cheaper-model",
  name: "Cheaper Model",
  provider: "openai",
  tier: "balanced",
  rates: {
    inputPerMillion: 1,
    outputPerMillion: 5,
  },
  cache: {
    readInputPerMillion: 0.5,
    writeInputPerMillion: 1,
  },
  batch: {
    supported: true,
    inputMultiplier: 0.5,
    outputMultiplier: 0.5,
  },
  supportedTasks: ["chat"],
  sourceUrl: "https://example.com",
  lastVerified: "2026-12-23",
  active: true,
};

const economyModel: ModelPricing = {
  id: "economy-model",
  name: "Economy Model",
  provider: "deepseek",
  tier: "economy",
  rates: {
    inputPerMillion: 0.5,
    outputPerMillion: 2,
  },
  batch: {
    supported: true,
    inputMultiplier: 0.5,
    outputMultiplier: 0.5,
  },
  supportedTasks: ["chat"],
  sourceUrl: "https://example.com",
  lastVerified: "2026-12-23",
  active: true,
};

const workload: Workload = {
  id: "workload-1",
  name: "Customer Support Chat",
  modelId: "original-model",
  taskType: "chat",
  qualityRequirement: "good-enough",
  monthlyRequests: 1000,
  avgInputTokens: 100_000,
  avgOutputTokens: 50_000,
  repeatedInputShare: 0,
  batchEligibleShare: 0,
};

const catalogue = [
  originalModel,
  cheaperModel,
  economyModel,
];

function createConfig(
  overrides: Partial<Parameters<typeof calculateOptimizedCost>[3]> = {},
) {
  return {
    allocations: [
      { modelId: "cheaper-model", trafficShare: 1 },
    ],
    enableCaching: false,
    enableBatching: false,
    cacheWriteTokensPerMonth: {},
    committedCapacityEligibleShare: 0,
    ...overrides,
  };
}

describe("calculateOptimizedCost", () => {
  it("calculates the original baseline cost correctly", () => {
    const result = calculateOptimizedCost(
      workload,
      originalModel,
      catalogue,
      createConfig(),
    );

    expect(result.baselineCost).toBe(700);
  });

  it("calculates model selection savings", () => {
    const result = calculateOptimizedCost(
      workload,
      originalModel,
      catalogue,
      createConfig(),
    );

    expect(result.costAfterModelSelection).toBe(350);
    expect(result.contributions.modelDowngradeSavings).toBe(350);
  });

  it("calculates savings from routing traffic across models", () => {
    const result = calculateOptimizedCost(
      workload,
      originalModel,
      catalogue,
      createConfig({
        allocations: [
          { modelId: "cheaper-model", trafficShare: 0.5 },
          { modelId: "economy-model", trafficShare: 0.5 },
        ],
      }),
    );

    expect(result.costAfterRouting).toBe(250);
    expect(result.contributions.routingSavings).toBe(100);
  });

  it("calculates prompt caching savings", () => {
    const cachingWorkload = {
      ...workload,
      repeatedInputShare: 0.5,
    };

    const result = calculateOptimizedCost(
      cachingWorkload,
      originalModel,
      catalogue,
      createConfig({
        enableCaching: true,
      }),
    );

    expect(result.costAfterCaching).toBe(325);
    expect(result.contributions.cachingSavings).toBe(25);
  });

  it("calculates batch processing savings", () => {
    const batchWorkload = {
      ...workload,
      batchEligibleShare: 0.5,
    };

    const result = calculateOptimizedCost(
      batchWorkload,
      originalModel,
      catalogue,
      createConfig({
        enableBatching: true,
      }),
    );

    expect(result.costAfterBatching).toBe(262.5);
    expect(result.contributions.batchingSavings).toBe(87.5);
  });

  it("applies the committed-capacity discount correctly", () => {
    const result = calculateOptimizedCost(
      workload,
      originalModel,
      catalogue,
      createConfig({
        committedCapacityEligibleShare: 0.5,
      }),
    );

    expect(result.costAfterDiscount).toBe(315);
    expect(result.contributions.committedCapacitySavings).toBe(35);
  });

  it("combines caching, batching and discount without double-counting", () => {
    const combinedWorkload = {
      ...workload,
      repeatedInputShare: 0.5,
      batchEligibleShare: 0.5,
    };

    const result = calculateOptimizedCost(
      combinedWorkload,
      originalModel,
      catalogue,
      createConfig({
        enableCaching: true,
        enableBatching: true,
        committedCapacityEligibleShare: 0.5,
      }),
    );

    expect(result.costAfterRouting).toBe(350);
    expect(result.contributions.cachingSavings).toBe(12.5);
    expect(result.contributions.batchingSavings).toBe(87.5);
    expect(result.contributions.committedCapacitySavings).toBe(25);
    expect(result.optimizedCost).toBe(225);
    expect(result.monthlySavings).toBe(475);
    expect(result.annualSavings).toBe(5700);
  });

  it("calculates savings percentage correctly", () => {
    const result = calculateOptimizedCost(
      workload,
      originalModel,
      catalogue,
      createConfig(),
    );

    expect(result.savingsPercentage).toBe(50);
  });

  it("rejects allocations whose traffic shares do not total 1", () => {
    expect(() =>
      calculateOptimizedCost(
        workload,
        originalModel,
        catalogue,
        createConfig({
          allocations: [
            { modelId: "cheaper-model", trafficShare: 0.6 },
          ],
        }),
      ),
    ).toThrow("Model allocation shares must total 1");
  });

  it("rejects a frontier workload routed to a non-frontier model", () => {
    const frontierWorkload = {
      ...workload,
      qualityRequirement: "frontier" as const,
    };

    expect(() =>
      calculateOptimizedCost(
        frontierWorkload,
        originalModel,
        catalogue,
        createConfig(),
      ),
    ).toThrow("Frontier quality requirement only permits frontier models");
  });
});
