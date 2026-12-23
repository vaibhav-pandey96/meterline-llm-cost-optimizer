import { describe, expect, it } from "vitest";
import { calculateRoutingCost } from "./routing";
import type { ModelPricing } from "@/lib/pricing";
import type { Workload } from "./types";

const primaryModel: ModelPricing = {
  id: "primary-model",
  name: "Primary Model",
  provider: "openai",
  tier: "frontier",
  rates: {
    inputPerMillion: 2,
    outputPerMillion: 10,
  },
  batch: { supported: false },
  supportedTasks: ["chat"],
  sourceUrl: "https://example.com/primary",
  lastVerified: "2026-12-23",
  active: true,
};

const secondaryModel: ModelPricing = {
  id: "secondary-model",
  name: "Secondary Model",
  provider: "openai",
  tier: "economy",
  rates: {
    inputPerMillion: 0.5,
    outputPerMillion: 2,
  },
  batch: { supported: false },
  supportedTasks: ["chat"],
  sourceUrl: "https://example.com/secondary",
  lastVerified: "2026-12-23",
  active: true,
};

const workload: Workload = {
  id: "workload-1",
  name: "Customer Support",
  modelId: "primary-model",
  taskType: "chat",
  qualityRequirement: "good-enough",
  monthlyRequests: 100_000,
  avgInputTokens: 1_000,
  avgOutputTokens: 500,
  repeatedInputShare: 0.3,
  batchEligibleShare: 0.4,
};

describe("calculateRoutingCost", () => {
  it("splits traffic correctly", () => {
    const result = calculateRoutingCost({
      workload,
      primaryModel,
      secondaryModel,
      secondaryTrafficShare: 0.3,
    });

    expect(result.primaryTrafficShare).toBe(0.7);
    expect(result.secondaryTrafficShare).toBe(0.3);
  });

  it("calculates primary model cost", () => {
    const result = calculateRoutingCost({
      workload,
      primaryModel,
      secondaryModel,
      secondaryTrafficShare: 0.3,
    });

    expect(result.primaryCost).toBe(490);
  });

  it("calculates secondary model cost", () => {
    const result = calculateRoutingCost({
      workload,
      primaryModel,
      secondaryModel,
      secondaryTrafficShare: 0.3,
    });

    expect(result.secondaryCost).toBe(45);
  });

  it("calculates optimized monthly cost", () => {
    const result = calculateRoutingCost({
      workload,
      primaryModel,
      secondaryModel,
      secondaryTrafficShare: 0.3,
    });

    expect(result.optimizedCost).toBe(535);
  });

  it("calculates monthly savings", () => {
    const result = calculateRoutingCost({
      workload,
      primaryModel,
      secondaryModel,
      secondaryTrafficShare: 0.3,
    });

    expect(result.monthlySavings).toBe(165);
  });

  it("rejects invalid traffic share", () => {
    expect(() =>
      calculateRoutingCost({
        workload,
        primaryModel,
        secondaryModel,
        secondaryTrafficShare: 1.5,
      })
    ).toThrow("Secondary traffic share");
  });

  it("rejects routing to the same model", () => {
    expect(() =>
      calculateRoutingCost({
        workload,
        primaryModel,
        secondaryModel: primaryModel,
        secondaryTrafficShare: 0.3,
      })
    ).toThrow("two different models");
  });

  it("rejects a model that does not support the workload task", () => {
    expect(() =>
      calculateRoutingCost({
        workload: {
          ...workload,
          taskType: "code-generation",
        },
        primaryModel,
        secondaryModel,
        secondaryTrafficShare: 0.3,
      })
    ).toThrow("does not support");
  });
});
