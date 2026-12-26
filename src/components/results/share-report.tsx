"use client";

import { useRef, useState } from "react";

import type { Workload } from "@/lib/cost-engine/types";

import { LeadCapture } from "./lead-capture";

type ShareReportProps = {
  monthlySavings: number;
} & (
  | {
      workloads: Workload[];
      publicPath?: never;
    }
  | {
      publicPath: string;
      workloads?: never;
    }
);

export function ShareReport({
  workloads,
  publicPath,
  monthlySavings,
}: ShareReportProps) {
  const [reportUrl, setReportUrl] = useState(
    publicPath ?? "",
  );

  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  const pendingReport = useRef<Promise<string> | null>(
    null,
  );

  async function ensurePublicId(): Promise<string> {
    if (reportUrl) {
      return reportUrl.substring("/reports/".length);
    }

    if (pendingReport.current) {
      return pendingReport.current;
    }

    if (!workloads || workloads.length === 0) {
      throw new Error("No workloads available.");
    }

    const request = (async () => {
      const response = await fetch("/api/reports", {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify({ workloads }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error ?? "Unable to create report.",
        );
      }

      if (
        typeof data.publicId !== "string" ||
        data.reportUrl !== `/reports/${data.publicId}`
      ) {
        throw new Error("Invalid report URL.");
      }

      setReportUrl(data.reportUrl);

      return data.publicId as string;
    })();

    pendingReport.current = request;

    try {
      return await request;
    } finally {
      pendingReport.current = null;
    }
  }

  async function handleShare() {
    if (loading || reportUrl) return;

    setLoading(true);
    setError("");

    try {
      await ensurePublicId();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to create report.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy() {
    try {
      const absoluteUrl = new URL(
        reportUrl,
        window.location.origin,
      ).toString();

      await navigator.clipboard.writeText(absoluteUrl);

      setCopied(true);
      setError("");
    } catch {
      setError(
        "Unable to copy automatically. Open the report and copy its URL manually.",
      );
    }
  }

  return (
    <div className="space-y-6">
      <LeadCapture
        monthlySavings={monthlySavings}
        getPublicId={ensurePublicId}
      />

      <section className="space-y-4 rounded-xl border bg-card p-6">
        <div className="space-y-1">
          <h3 className="text-xl font-semibold">
            Share your report
          </h3>

          <p className="text-sm text-muted-foreground">
            Share your optimization results using a public
            link. Personal information and custom workload
            names are excluded.
          </p>
        </div>

        {!reportUrl ? (
          <button
            type="button"
            onClick={handleShare}
            disabled={loading}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50"
          >
            {loading
              ? "Creating report..."
              : "Generate shareable link"}
          </button>
        ) : (
          <div className="space-y-3">
            <div className="break-all rounded-lg border bg-muted/50 p-3 text-sm">
              {reportUrl}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
              >
                {copied ? "Copied!" : "Copy link"}
              </button>

              <a
                href={reportUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border px-4 py-2 text-sm font-medium"
              >
                Open report
              </a>
            </div>
          </div>
        )}

        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}

        <span className="sr-only" aria-live="polite">
          {copied
            ? "Report link copied to clipboard"
            : ""}
        </span>
      </section>
    </div>
  );
}