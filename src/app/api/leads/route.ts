import { NextResponse } from "next/server";
import { sendReportEmail } from "@/lib/email";

import { leadSchema } from "@/lib/validation/lead";

import {
  saveLead,
  LeadReportNotFoundError,
} from "@/lib/leads";

import { checkWriteRateLimit } from "@/lib/rate-limit";

const MAX_BODY_BYTES = 4096;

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
  if (
    !request.headers
      .get("content-type")
      ?.includes("application/json")
  ) {
    return NextResponse.json(
      { error: "Expected a JSON request body." },
      { status: 415 },
    );
  }

  let body: unknown;

  try {
    body = await readRequestBody(request);
  } catch (error) {
    const isTooLarge =
      error instanceof Error &&
      error.message === "BODY_TOO_LARGE";

    return NextResponse.json(
      {
        error: isTooLarge
          ? "Request body is too large."
          : "Invalid JSON request body.",
      },
      {
        status: isTooLarge ? 413 : 400,
      },
    );
  }

  const parsed = leadSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ??
          "Invalid lead information.",
      },
      { status: 400 },
    );
  }

  try {
    const allowed = await checkWriteRateLimit(
      request,
      "leads",
    );

    if (!allowed) {
      return NextResponse.json(
        {
          error:
            "Too many submissions. Please try again later.",
        },
        {
          status: 429,
          headers: {
            "Retry-After": "3600",
          },
        },
      );
    }
  } catch {
    return NextResponse.json(
      {
        error:
          "Lead submissions are temporarily unavailable.",
      },
      { status: 503 },
    );
  }

  try {
    const lead = await saveLead(parsed.data);

    const emailAccepted = await sendReportEmail({
      email: parsed.data.email,
      publicId: lead.publicId,
      report: lead.report,
    });

    return NextResponse.json(
      {
        leadId: lead.leadId,
        intent: lead.intent,
        reportUrl: `/reports/${lead.publicId}`,
        emailStatus: emailAccepted
          ? "accepted"
          : "failed",
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof LeadReportNotFoundError) {
      return NextResponse.json(
        {
          error: "Report not found or expired.",
        },
        { status: 404 },
      );
    }

    console.error("Lead submission failed");

    return NextResponse.json(
      {
        error:
          "Unable to save your details. Please try again.",
      },
      { status: 503 },
    );
  }
}