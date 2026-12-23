import { describe, expect, it } from "vitest";
import { calculateBaselineCost } from "./calculations";
import type { ModelPricing } from "@/lib/pricing";
import type { Workload } from "./types";

const mockModel: ModelPricing = {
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

const mockWorkload: Workload = {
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

describe("calculateBaselineCost", () => {
  it("calculates monthly input and output tokens", () => {
    const result = calculateBaselineCost({
      workload: mockWorkload,
      model: mockModel,
    });

    expect(result.monthlyInputTokens).toBe(100_000_000);
    expect(result.monthlyOutputTokens).toBe(50_000_000);
  });

  it("calculates input cost correctly", () => {
    const result = calculateBaselineCost({
      workload: mockWorkload,
      model: mockModel,
    });

    expect(result.inputCost).toBe(200);
  });

  it("calculates output cost correctly", () => {
    const result = calculateBaselineCost({
      workload: mockWorkload,
      model: mockModel,
    });

    expect(result.outputCost).toBe(500);
  });

  it("calculates total monthly cost correctly", () => {
    const result = calculateBaselineCost({
      workload: mockWorkload,
      model: mockModel,
    });

    expect(result.totalCost).toBe(700);
  });

  it("returns zero cost for zero requests", () => {
    const result = calculateBaselineCost({
      workload: {
        ...mockWorkload,
        monthlyRequests: 0,
      },
      model: mockModel,
    });

    expect(result.totalCost).toBe(0);
  });
});
