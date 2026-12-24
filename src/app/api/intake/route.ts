import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";

import { createSupabaseServerClient } from "@/lib/supabase/server";

import { intakeRequestSchema } from "@/lib/validation/intake";

import { extractWorkloads } from "@/lib/ai/intake";

import { getClientIpHash } from "@/lib/ai/security";

import OpenAI from "openai";
import { ZodError } from "zod";

const MAX_BODY_BYTES = 24 * 1024;

async function readRequestBody(
  request: Request,
): Promise<unknown> {
  if (!request.body) {
    throw new Error("EMPTY_BODY");
  }

  const reader = request.body.getReader();

  const decoder = new TextDecoder("utf-8", {
    fatal: true,
  });

  let totalBytes = 0;
  let body = "";

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      totalBytes += value.byteLength;

      if (totalBytes > MAX_BODY_BYTES) {
        await reader.cancel();
        throw new Error("BODY_TOO_LARGE");
      }

      body += decoder.decode(value, {
        stream: true,
      });
    }

    body += decoder.decode();

    return JSON.parse(body);
  } finally {
    reader.releaseLock();
  }
}

export async function POST(request: Request) {
  // Step 1: Check request type.
  if (
    !request.headers
      .get("content-type")
      ?.includes("application/json")
  ) {
    return NextResponse.json(
      {
        error: "Expected a JSON request body.",
      },
      { status: 415 },
    );
  }

  // Step 2: Read the request with a body-size limit.
  let body: unknown;

  try {
    body = await readRequestBody(request);
  }  catch (error) {
  if (error instanceof OpenAI.APIError) {
    console.error("Groq API error:", {
      status: error.status,
      code: error.code,
      type: error.type,
    });
  } else if (error instanceof ZodError) {
    console.error(
      "AI validation failed:",
      error.issues.map((issue) => ({
        path: issue.path,
        code: issue.code,
      })),
    );
  } else {
    console.error(
      "AI workload extraction failed:",
      error instanceof Error ? error.name : "Unknown error",
    );
  }

  return NextResponse.json(
    {
      error:
        "AI could not extract your workloads. Please try again or use the manual form.",
    },
    { status: 502 },
  );
}

  // Step 3: Validate description.
  const parsed = intakeRequestSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ??
          "Invalid workload description.",
      },
      { status: 400 },
    );
  }

  // Step 4: Check that AI is configured.
  if (!process.env.GROQ_API_KEY) {
    return NextResponse.json(
      {
        error:
          "AI intake is unavailable. Please use the manual form.",
      },
      { status: 503 },
    );
  }

  try {
    const ipHash = getClientIpHash(request);

    const supabase = createSupabaseServerClient();

    const requestId = randomUUID();

    // Step 5: Reserve budget before calling OpenAI.
    const { data: reservation, error: reservationError } =
      await supabase.rpc("reserve_ai_intake", {
        p_request_id: requestId,
        p_ip_hash: ipHash,
      });

    // Fail closed if the database is unavailable.
    if (reservationError) {
      console.error(
        "AI budget reservation failed:",
        reservationError.code,
      );

      return NextResponse.json(
        {
          error:
            "AI intake is temporarily unavailable. Please use the manual form.",
        },
        { status: 503 },
      );
    }

    if (reservation === "rate_limited") {
      return NextResponse.json(
        {
          error:
            "Too many AI requests. Please wait a minute or use the manual form.",
        },
        {
          status: 429,
          headers: {
            "Retry-After": "60",
          },
        },
      );
    }

    if (reservation === "budget_exhausted") {
      return NextResponse.json(
        {
          error:
            "Today's AI budget is exhausted. Please use the manual form.",
        },
        { status: 429 },
      );
    }

    if (reservation !== "allowed") {
      return NextResponse.json(
        {
          error: "AI intake is unavailable.",
        },
        { status: 503 },
      );
    }

    // Step 6: Call OpenAI only after successful reservation.
    const extracted = await extractWorkloads(
      parsed.data.description,
    );

    // Step 7: Settle conservative usage cost.
    if (
      extracted.accountedCostMicros !== null &&
      extracted.accountedCostMicros <= 600000
    ) {
      try {
        const { error: settlementError } =
          await supabase.rpc("settle_ai_intake", {
            p_request_id: requestId,
            p_cost_micros: extracted.accountedCostMicros,
          });

        if (settlementError) {
          console.error(
            "AI usage settlement failed:",
            settlementError.code,
          );
        }
      } catch {
        console.error("AI usage settlement unavailable");
      }
    }

    // Step 8: Return validated workloads.
    return NextResponse.json(extracted.data);
  } catch {
    // Do not expose API keys, raw prompts or database errors.
    // Retain the reservation because usage may be billable.
    console.error("AI workload extraction failed");

    return NextResponse.json(
      {
        error:
          "AI could not extract your workloads. Please try again or use the manual form.",
      },
      { status: 502 },
    );
  }
}