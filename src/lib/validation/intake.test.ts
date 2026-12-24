// @vitest-environment node

import { describe, expect, it } from "vitest";

import { validateAIIntake } from "./intake";

const validWorkload = {
  name: "Customer support chatbot",
  modelId: "gpt-6.2-sol",
  taskType: "chat",
  qualityRequirement: "good-enough",
  monthlyRequests: 40000,
  avgInputTokens: 2000,
  avgOutputTokens: 300,
  repeatedInputShare: 0.6,
  batchEligibleShare: 0,

  inferredFields: [
    "avgInputTokens",
    "avgOutputTokens",
  ],
};

describe("validateAIIntake", () => {
  it("accepts valid multi-workload AI responses", () => {
    const result = validateAIIntake({
      workloads: [
        validWorkload,
        {
          ...validWorkload,
          name: "Ticket classification",
          modelId: "claude-sonnet-5-6",
          taskType: "classification",
          qualityRequirement: "cheapest-that-works",
          monthlyRequests: 200000,
          batchEligibleShare: 1,
        },
      ],
    });

    expect(result.workloads).toHaveLength(2);

    expect(
      result.workloads[0].workload.modelId,
    ).toBe("gpt-6.2-sol");

    expect(
      result.workloads[0].inferredFields,
    ).toContain("avgInputTokens");

    expect(
      result.workloads[0].workload.id,
    ).toBeTruthy();

    expect(
      result.workloads[0].workload.id,
    ).not.toBe(result.workloads[1].workload.id);

    expect(
      result.workloads[1].workload.batchEligibleShare,
    ).toBe(1);
  });

  it("rejects hallucinated model IDs", () => {
    expect(() =>
      validateAIIntake({
        workloads: [
          {
            ...validWorkload,
            modelId: "nonexistent-model-123",
          },
        ],
      }),
    ).toThrow();
  });

  it("rejects invalid token counts and percentage ranges", () => {
    expect(() =>
      validateAIIntake({
        workloads: [
          {
            ...validWorkload,
            avgInputTokens: -100,
          },
        ],
      }),
    ).toThrow();

    expect(() =>
      validateAIIntake({
        workloads: [
          {
            ...validWorkload,
            repeatedInputShare: 1.5,
          },
        ],
      }),
    ).toThrow();
  });
});