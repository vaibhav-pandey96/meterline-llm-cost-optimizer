import { MODEL_CATALOGUE } from "@/lib/pricing";

import type { Workload } from "./types";
import { createOptimizationPlan } from "./planner";

export function calculateWorkloadReport(
  workloads: Workload[],
) {
  const calculatedOn = new Date()
    .toISOString()
    .slice(0, 10);

  const lines = workloads.map((workload) => ({
    workload,
    plan: createOptimizationPlan(
      workload,
      MODEL_CATALOGUE,
      0,
      calculatedOn,
    ),
  }));

  const totals = {
    baselineCost: 0,
    optimizedCost: 0,
    monthlySavings: 0,
    annualSavings: 0,
    savingsPercentage: 0,

    meterlineMonthlyCost: 0,
    meterlineAdditionalMonthlySavings: 0,
    meterlineAdditionalAnnualSavings: 0,

    contributions: {
      modelDowngradeSavings: 0,
      routingSavings: 0,
      cachingSavings: 0,
      batchingSavings: 0,
      committedCapacitySavings: 0,
    },
  };

  for (const { plan } of lines) {
    const { result, meterlineResult } = plan;

    totals.baselineCost += result.baselineCost;
    totals.optimizedCost += result.optimizedCost;
    totals.monthlySavings += result.monthlySavings;

    totals.meterlineMonthlyCost +=
      meterlineResult.optimizedCost;

    totals.meterlineAdditionalMonthlySavings +=
      result.optimizedCost -
      meterlineResult.optimizedCost;

    totals.contributions.modelDowngradeSavings +=
      result.contributions.modelDowngradeSavings;

    totals.contributions.routingSavings +=
      result.contributions.routingSavings;

    totals.contributions.cachingSavings +=
      result.contributions.cachingSavings;

    totals.contributions.batchingSavings +=
      result.contributions.batchingSavings;

    totals.contributions.committedCapacitySavings +=
      result.contributions.committedCapacitySavings;
  }

  totals.annualSavings =
    totals.monthlySavings * 12;

  totals.meterlineAdditionalAnnualSavings =
    totals.meterlineAdditionalMonthlySavings * 12;

  totals.savingsPercentage =
    totals.baselineCost > 0
      ? (totals.monthlySavings / totals.baselineCost) * 100
      : 0;

  return {
    calculatedOn,
    lines,
    totals,
  };
}

export type WorkloadReport = ReturnType<
  typeof calculateWorkloadReport
>;