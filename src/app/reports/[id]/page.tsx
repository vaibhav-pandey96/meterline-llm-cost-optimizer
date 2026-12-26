import { Suspense } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";

import { getPublicReport } from "@/lib/reports";

import { ResultsDashboard } from "@/components/results/results-dashboard";
import { ShareReport } from "@/components/results/share-report";

interface ReportPageProps {
  params: Promise<{
    id: string;
  }>;
}

async function PublicReportContent({
  params,
}: ReportPageProps) {
  const { id } = await params;

  const report = await getPublicReport(id);

  if (!report) {
    notFound();
  }

  return (
    <main className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b pb-5">
        <div>
          <Link
            href="/"
            className="text-2xl font-bold tracking-tight"
          >
            TokenPilot
          </Link>

          <p className="mt-1 text-sm text-muted-foreground">
            Shared optimization report
          </p>
        </div>

        <Link
          href="/"
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >
          Calculate your savings
        </Link>
      </header>

      <p className="text-sm text-muted-foreground">
        Report calculated on {report.calculatedOn}.
        Prices and recommendations reflect that calculation date.
      </p>

      <ResultsDashboard report={report} />

      <ShareReport
  publicPath={`/reports/${id}`}
  monthlySavings={report.totals.monthlySavings}
/>
    </main>
  );
}

export async function generateMetadata({
  params,
}: ReportPageProps): Promise<Metadata> {
  const { id } = await params;

  const report = await getPublicReport(id);

  if (!report) {
    return {
      title: "Report not found | TokenPilot",
    };
  }

  const annualSavings = new Intl.NumberFormat(
    "en-US",
    {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 2,
    },
  ).format(report.totals.annualSavings);

  const title =
    `Save ${annualSavings}/year on LLM costs | TokenPilot`;

  const description =
    `Discover how to reduce LLM API costs by ` +
    `${report.totals.savingsPercentage.toFixed(1)}% ` +
    `through model selection, routing, caching and batching.`;

  return {
    metadataBase: new URL(
      process.env.NEXT_PUBLIC_APP_URL ??
        "http://localhost:3000",
    ),

    title,
    description,

    openGraph: {
      title,
      description,
      type: "website",
      siteName: "TokenPilot",
      url: `/reports/${id}`,
    },

    twitter: {
      card: "summary_large_image",
      title,
      description,
    },

    robots: {
      index: false,
      follow: true,
    },
  };
}

export default function ReportPage({
  params,
}: ReportPageProps) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-6xl px-4 py-12">
          <p className="text-muted-foreground">
            Loading optimization report...
          </p>
        </main>
      }
    >
      <PublicReportContent params={params} />
    </Suspense>
  );
}