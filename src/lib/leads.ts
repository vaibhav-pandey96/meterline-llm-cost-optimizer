import { createSupabaseServerClient } from "@/lib/supabase/server";

import type {
  LeadInput,
  LeadIntent,
} from "@/lib/validation/lead";

import type { WorkloadReport } from "@/lib/cost-engine/report";

export class LeadReportNotFoundError extends Error {
  constructor() {
    super("Report not found or expired");
    this.name = "LeadReportNotFoundError";
  }
}

function getLeadIntent(
  monthlySavings: number,
): LeadIntent {
  if (monthlySavings > 1000) {
    return "request-call";
  }

  if (monthlySavings < 50) {
    return "price-alert";
  }

  return "save-report";
}

export async function saveLead(input: LeadInput) {
  const supabase = createSupabaseServerClient();

  // Resolve the public UUID to the internal report ID.
  const { data: reportData, error: reportError } =
    await supabase
      .from("reports")
      .select("id, calculation_result, expires_at")
      .eq("public_id", input.publicId)
      .maybeSingle();

  if (reportError) {
    console.error(
      "Failed to retrieve report for lead",
      reportError.code,
    );

    throw new Error("Unable to retrieve report");
  }

  if (!reportData?.calculation_result) {
    throw new LeadReportNotFoundError();
  }

  if (
    reportData.expires_at &&
    new Date(reportData.expires_at).getTime() <= Date.now()
  ) {
    throw new LeadReportNotFoundError();
  }

  const report =
    reportData.calculation_result as WorkloadReport;

  // Determine the conversion intent using saved,
  // server-calculated savings rather than client values.
  const intent = getLeadIntent(
    report.totals.monthlySavings,
  );

  const { data: lead, error: leadError } =
    await supabase
      .from("leads")
      .insert({
        report_id: reportData.id,
        email: input.email,
        company_name: input.companyName || null,
        role: input.role || null,
        monthly_spend_band:
          input.monthlySpendBand || null,
        intent,
      })
      .select("id")
      .single();

  if (leadError || !lead?.id) {
    console.error(
      "Failed to save lead",
      leadError?.code,
    );

    throw new Error("Unable to save lead");
  }

  return {
    leadId: lead.id,
    publicId: input.publicId,
    intent,
    report,
  };
}