import { describe, expect, it } from "vitest";
import { calculateBatchingCost } from "./batching";
import type { ModelPricing } from "@/lib/pricing";
import type { Workload } from "./types";

const model: ModelPricing = {
  id: "test-model",
  name: "Test Model",
  provider: "openai",
  tier: "balanced",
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
  sourceUrl: "https://example.com/pricing",
  lastVerified: "2026-12-23",
  active: true,
};

const workload: Workload = {
  id: "workload-1",
  name: "Customer Support",
  modelId: "test-model",
  taskType: "chat",
  qualityRequirement: "good-enough",
  monthlyRequests: 100_000,
  avgInputTokens: 1_000,
  avgOutputTokens: 500,
  repeatedInputShare: 0.3,
  batchEligibleShare: 0.4,
};

describe("calculateBatchingCost", () => {
  it("calculates eligible requests", () => {
    const result = calculateBatchingCost(workload, model);
    expect(result.eligibleRequests).toBe(40_000);
  });

  it("calculates standard request cost", () => {
    const result = calculateBatchingCost(workload, model);
    expect(result.standardCost).toBe(420);
  });

  it("calculates batch request cost", () => {
    const result = calculateBatchingCost(workload, model);
    expect(result.batchCost).toBe(140);
  });

  it("calculates optimized monthly cost", () => {
    const result = calculateBatchingCost(workload, model);
    expect(result.optimizedCost).toBe(560);
  });

  it("calculates monthly savings", () => {
    const result = calculateBatchingCost(workload, model);
    expect(result.monthlySavings).toBe(140);
  });

  it("rejects unsupported batch processing", () => {
    const unsupportedModel = {
      ...model,
      batch: { supported: false },
    };

    expect(() =>
      calculateBatchingCost(workload, unsupportedModel)
    ).toThrow("Batch processing is not supported");
  });

  it("rejects invalid batch eligible share", () => {
    expect(() =>
      calculateBatchingCost(
        { ...workload, batchEligibleShare: 1.5 },
        model
      )
    ).toThrow("Batch eligible share");
  });
});
