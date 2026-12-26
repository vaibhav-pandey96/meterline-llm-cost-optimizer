import { createSupabaseServerClient } from "@/lib/supabase/server";

import {
  calculateWorkloadReport,
  type WorkloadReport,
} from "@/lib/cost-engine/report";

import type { Workload } from "@/lib/cost-engine/types";

export function preparePublicReport(
  workloads: Workload[],
): WorkloadReport {
  // Remove user-entered names and IDs because they may
  // contain personal or confidential information.
  const publicWorkloads = workloads.map(
    (workload, index) => ({
      id: `workload-${index + 1}`,
      name: `Workload ${index + 1}`,
      modelId: workload.modelId,
      taskType: workload.taskType,
      qualityRequirement: workload.qualityRequirement,
      monthlyRequests: workload.monthlyRequests,
      avgInputTokens: workload.avgInputTokens,
      avgOutputTokens: workload.avgOutputTokens,
      repeatedInputShare: workload.repeatedInputShare,
      batchEligibleShare: workload.batchEligibleShare,
    }),
  );

  // Always calculate the public report on the server.
  return calculateWorkloadReport(publicWorkloads);
}

export async function savePublicReport(
  report: WorkloadReport,
): Promise<string> {
  const supabase = createSupabaseServerClient();

  const { data, error } = await supabase
    .from("reports")
    .insert({
      workload: report.lines.map(({ workload }) => workload),

      calculation_result: report,

      total_monthly_spend: report.totals.baselineCost,

      potential_monthly_savings:
        report.totals.monthlySavings,
    })
    .select("public_id")
    .single();

  if (error || !data?.public_id) {
    console.error("Failed to save public report", error?.code);

    throw new Error("Unable to save report");
  }

  return data.public_id;
}

export async function getPublicReport(
  publicId: string,
): Promise<WorkloadReport | null> {
  const uuidPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (!uuidPattern.test(publicId)) {
    return null;
  }

  const supabase = createSupabaseServerClient();

  const { data, error } = await supabase
    .from("reports")
    .select("calculation_result, expires_at")
    .eq("public_id", publicId)
    .maybeSingle();

  if (error) {
    console.error("Failed to retrieve report", error.code);

    throw new Error("Unable to retrieve report");
  }

  if (!data?.calculation_result) {
    return null;
  }

  if (
    data.expires_at &&
    new Date(data.expires_at).getTime() <= Date.now()
  ) {
    return null;
  }

  return data.calculation_result as WorkloadReport;
}