import "server-only";

import type {
  WorkloadReport,
} from "@/lib/cost-engine/report";

interface ReportEmailInput {
  email: string;
  publicId: string;
  report: WorkloadReport;
}

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
});

export async function sendReportEmail({
  email,
  publicId,
  report,
}: ReportEmailInput): Promise<boolean> {
  const apiKey = process.env.BREVO_API_KEY;
  const fromEmail = process.env.BREVO_FROM_EMAIL;
  const fromName =
    process.env.BREVO_FROM_NAME ?? "TokenPilot";

  const appUrl = process.env.NEXT_PUBLIC_APP_URL;

  if (!apiKey || !fromEmail || !appUrl) {
    console.error("Email service is not configured");

    return false;
  }

  const reportUrl = new URL(
    `/reports/${publicId}`,
    appUrl,
  ).toString();

  const { totals } = report;

  const textContent = [
    "Thank you for using TokenPilot!",
    "",
    "Your LLM cost optimization report is ready.",
    "",
    `Current monthly cost: ${currency.format(totals.baselineCost)}`,
    `Optimized monthly cost: ${currency.format(totals.optimizedCost)}`,
    `Estimated monthly savings: ${currency.format(totals.monthlySavings)}`,
    `Estimated annual savings: ${currency.format(totals.annualSavings)}`,
    "",
    `View your full report: ${reportUrl}`,
    "",
    "These estimates are based on published model prices and workload assumptions.",
    "",
    "Regards,",
    "TokenPilot",
  ].join("\n");

  try {
    const response = await fetch(
      "https://api.brevo.com/v3/smtp/email",
      {
        method: "POST",

        headers: {
          "api-key": apiKey,
          "Content-Type": "application/json",
          Accept: "application/json",
        },

        body: JSON.stringify({
          sender: {
            name: fromName,
            email: fromEmail,
          },

          to: [{ email }],

          subject:
            "Your TokenPilot LLM optimization report",

          textContent,
        }),

        signal: AbortSignal.timeout(10000),
      },
    );

    if (!response.ok) {
      console.error(
        "Email provider rejected request:",
        response.status,
      );

      return false;
    }

    return true;
  } catch {
    console.error("Report email delivery request failed");

    return false;
  }
}