import { describe, expect, it } from "vitest";
import { calculatePromptCachingCost } from "./calculations";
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
  cache: {
    readInputPerMillion: 0.5,
    writeInputPerMillion: 2.5,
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

describe("calculatePromptCachingCost", () => {
  it("calculates cached tokens correctly", () => {
    const result = calculatePromptCachingCost({
      workload,
      model,
      cacheWriteTokensPerMonth: 30_000_000,
    });

    expect(result.monthlyCachedTokens).toBe(30_000_000);
  });

  it("calculates cache read cost correctly", () => {
    const result = calculatePromptCachingCost({
      workload,
      model,
      cacheWriteTokensPerMonth: 30_000_000,
    });

    expect(result.cachedReadCost).toBe(15);
  });

  it("includes cache write cost", () => {
    const result = calculatePromptCachingCost({
      workload,
      model,
      cacheWriteTokensPerMonth: 30_000_000,
    });

    expect(result.cacheWriteCost).toBe(75);
  });

  it("calculates optimized input and total cost", () => {
    const result = calculatePromptCachingCost({
      workload,
      model,
      cacheWriteTokensPerMonth: 30_000_000,
    });

    expect(result.optimizedInputCost).toBe(230);
    expect(result.optimizedTotalCost).toBe(730);
  });

  it("rejects caching when the model does not support it", () => {
    const modelWithoutCache = {
      ...model,
      cache: undefined,
    };

    expect(() =>
      calculatePromptCachingCost({
        workload,
        model: modelWithoutCache,
        cacheWriteTokensPerMonth: 30_000_000,
      })
    ).toThrow("Caching is not supported");
  });

  it("rejects invalid repeated input share", () => {
    expect(() =>
      calculatePromptCachingCost({
        workload: {
          ...workload,
          repeatedInputShare: 1.5,
        },
        model,
        cacheWriteTokensPerMonth: 30_000_000,
      })
    ).toThrow("Repeated input share");
  });
});
