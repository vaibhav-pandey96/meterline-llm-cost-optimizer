import { z } from "zod";

import {
  taskTypeSchema,
  workloadSchema,
  qualityRequirementSchema,
  workloadsSchema,
} from "./workload";

export const MAX_DESCRIPTION_LENGTH = 3000;

// Validate the user's plain-English description.
export const intakeRequestSchema = z.object({
  description: z
    .string()
    .trim()
    .min(10, "Please describe your workload in more detail.")
    .max(
      MAX_DESCRIPTION_LENGTH,
      "Description cannot exceed 3000 characters.",
    ),
});

// Identify fields estimated or inferred by the AI.
export const inferredFieldSchema = z.enum([
  "name",
  "modelId",
  "taskType",
  "qualityRequirement",
  "monthlyRequests",
  "avgInputTokens",
  "avgOutputTokens",
  "repeatedInputShare",
  "batchEligibleShare",
]);

// Schema supplied to OpenAI Structured Outputs.
export const aiWorkloadSchema = z.object({
  name: z.string(),

  modelId: z.string(),

  taskType: taskTypeSchema,

  qualityRequirement: qualityRequirementSchema,

  monthlyRequests: z.number(),

  avgInputTokens: z.number(),

  avgOutputTokens: z.number(),

  repeatedInputShare: z.number(),

  batchEligibleShare: z.number(),

  inferredFields: z.array(inferredFieldSchema),
});

export const aiIntakeResponseSchema = z.object({
  workloads: z.array(aiWorkloadSchema),
});

// Validate AI output against our actual application rules.
export function validateAIIntake(data: unknown) {
  const parsed = aiIntakeResponseSchema.parse(data);

  const workloads = workloadsSchema.parse(
    parsed.workloads.map((workload) => ({
      ...workload,
      id: crypto.randomUUID(),
    })),
  );

  return {
    workloads: workloads.map((workload, index) => ({
      workload,
      inferredFields: [
        ...new Set(parsed.workloads[index].inferredFields),
      ],
    })),
  };
}

export type InferredField = z.infer<
  typeof inferredFieldSchema
>;

export type AIIntakeResponse = ReturnType<
  typeof validateAIIntake
>;

export const intakeResultSchema = z.object({
  workloads: z.array(
    z.object({
      workload: workloadSchema,
      inferredFields: z.array(inferredFieldSchema),
    }),
  ).min(1).max(10),
});