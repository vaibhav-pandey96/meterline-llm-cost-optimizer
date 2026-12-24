import "server-only";

import OpenAI from "openai";
import { zodResponseFormat } from "openai/helpers/zod";

import { INTAKE_SYSTEM_PROMPT } from "./prompts";

import {
  intakeRequestSchema,
  aiIntakeResponseSchema,
  validateAIIntake,
} from "@/lib/validation/intake";

export const INTAKE_MODEL = "openai/gpt-oss-20b";

export const MAX_INTAKE_OUTPUT_TOKENS = 2000;

export const INTAKE_TIMEOUT_MS = 15000;

export async function extractWorkloads(
  description: string,
) {
  const input = intakeRequestSchema.parse({
    description,
  });

  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    throw new Error("AI intake is currently unavailable");
  }

  const client = new OpenAI({
    apiKey,
    baseURL: "https://api.groq.com/openai/v1",
    timeout: INTAKE_TIMEOUT_MS,
    maxRetries: 0,
  });

  const response = await client.chat.completions.create({
    model: INTAKE_MODEL,

    messages: [
      {
        role: "system",
        content: INTAKE_SYSTEM_PROMPT,
      },
      {
        role: "user",
        content: input.description,
      },
    ],

    response_format: zodResponseFormat(
      aiIntakeResponseSchema,
      "workload_intake",
    ),

    reasoning_effort: "low",

    max_completion_tokens: MAX_INTAKE_OUTPUT_TOKENS,
  });

  const choice = response.choices[0];

  console.log("AI response status:", {
    finishReason: choice?.finish_reason,
    hasContent: Boolean(choice?.message.content),
    usage: response.usage,
  });

  if (
    !choice ||
    choice.finish_reason !== "stop" ||
    !choice.message.content
  ) {
    throw new Error(
      "AI could not extract valid workload information",
    );
  }

  const parsed: unknown = JSON.parse(
    choice.message.content,
  );

  const data = validateAIIntake(parsed);

  const usage = response.usage;

  let accountedCostMicros: number | null = null;

  if (
    usage &&
    Number.isSafeInteger(usage.prompt_tokens) &&
    Number.isSafeInteger(usage.completion_tokens) &&
    usage.prompt_tokens >= 0 &&
    usage.completion_tokens >= 0
  ) {
    // Retain our conservative budget accounting,
    // even when actual free-tier charges are zero.
    accountedCostMicros = Math.ceil(
      usage.prompt_tokens * 0.55 +
      usage.completion_tokens * 0.825,
    );
  }

  return {
    data,
    accountedCostMicros,
  };
}