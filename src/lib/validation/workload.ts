import { z } from "zod";
import { MODEL_CATALOGUE } from "@/lib/pricing";

export const taskTypeSchema = z.enum([
  "chat",
  "classification",
  "summarization",
  "code-generation",
  "rag",
  "agentic",
]);

export const qualityRequirementSchema = z.enum([
  "frontier",
  "good-enough",
  "cheapest-that-works",
]);

export const workloadSchema = z.object({
  id: z.string().min(1),

  name: z
    .string()
    .trim()
    .min(1, "Workload name is required")
    .max(100),

  modelId: z.string().refine(
    (id) =>
      MODEL_CATALOGUE.some(
        (model) => model.id === id && model.active,
      ),
    {
      message: "Select a valid model",
    },
  ),

  taskType: taskTypeSchema,

  qualityRequirement: qualityRequirementSchema,

  monthlyRequests: z
    .number()
    .int()
    .min(1, "Enter at least one monthly request")
    .max(1_000_000_000),

  avgInputTokens: z
    .number()
    .int()
    .min(1, "Input tokens must be greater than zero")
    .max(10_000_000),

  avgOutputTokens: z
    .number()
    .int()
    .min(0)
    .max(10_000_000),

  repeatedInputShare: z
    .number()
    .min(0)
    .max(1),

  batchEligibleShare: z
    .number()
    .min(0)
    .max(1),
});

export const workloadsSchema = z
  .array(workloadSchema)
  .min(1, "Add at least one workload")
  .max(10, "A maximum of 10 workloads is supported");

export type ValidatedWorkload = z.infer<
  typeof workloadSchema
>;

export type ValidatedWorkloads = z.infer<
  typeof workloadsSchema
>;