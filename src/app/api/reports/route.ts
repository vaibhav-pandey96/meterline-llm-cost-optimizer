import { NextResponse } from "next/server";

import { workloadsSchema } from "@/lib/validation/workload";
import { checkWriteRateLimit } from "@/lib/rate-limit";

import {
  preparePublicReport,
  savePublicReport,
} from "@/lib/reports";

const MAX_BODY_BYTES = 24 * 1024;

export async function POST(request: Request) {
  if (!request.body) {
    return NextResponse.json(
      { error: "Request body is required" },
      { status: 400 },
    );
  }

  let body: unknown;

  try {
    const reader = request.body.getReader();

    const decoder = new TextDecoder();

    let totalBytes = 0;
    let rawBody = "";

    while (true) {
      const { done, value } = await reader.read();

      if (done) {
        break;
      }

      totalBytes += value.byteLength;

      if (totalBytes > MAX_BODY_BYTES) {
        await reader.cancel();

        return NextResponse.json(
          { error: "Request body is too large" },
          { status: 413 },
        );
      }

      rawBody += decoder.decode(value, { stream: true });
    }

    rawBody += decoder.decode();

    body = JSON.parse(rawBody);
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body" },
      { status: 400 },
    );
  }

  const workloads =
    typeof body === "object" &&
    body !== null &&
    "workloads" in body
      ? body.workloads
      : undefined;

  const validation = workloadsSchema.safeParse(
    workloads,
  );

  if (!validation.success) {
    return NextResponse.json(
      {
        error: "Invalid workload data",
        issues: validation.error.issues,
      },
      { status: 400 },
    );
  }

  try {
  const allowed = await checkWriteRateLimit(
    request,
    "reports",
  );

  if (!allowed) {
    return NextResponse.json(
      {
        error:
          "Too many report requests. Please try again in a minute.",
      },
      {
        status: 429,
        headers: {
          "Retry-After": "60",
        },
      },
    );
  }
} catch {
  return NextResponse.json(
    {
      error:
        "Report creation is temporarily unavailable.",
    },
    { status: 503 },
  );
}

  let report;

  try {
    report = preparePublicReport(validation.data);
  } catch {
    return NextResponse.json(
      {
        error:
          "Unable to calculate report. Review your workload settings.",
      },
      { status: 400 },
    );
  }

  try {
    const publicId = await savePublicReport(report);

    return NextResponse.json(
      {
        publicId,
        reportUrl: `/reports/${publicId}`,
      },
      { status: 201 },
    );
  } catch {
    return NextResponse.json(
      {
        error: "Unable to save report. Please try again.",
      },
      { status: 503 },
    );
  }
}