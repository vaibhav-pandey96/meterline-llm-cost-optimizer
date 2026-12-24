import { MODEL_CATALOGUE } from "@/lib/pricing";

import type { Workload } from "./types";
import { createOptimizationPlan } from "./planner";

export function calculateWorkloadReport(
  workloads: Workload[],
) {
  const asOf = new Date().toISOString().slice(0, 10);

  const lines = workloads.map((workload) => {
    try {
      const plan = createOptimizationPlan(
        workload,
        MODEL_CATALOGUE,
        0,
        asOf,
      );

      return {
        workload,
        plan,
      };
    } catch (error) {
      throw new Error(
        `${workload.name}: ${
          error instanceof Error
            ? error.message
            : "Unable to calculate workload costs"
        }`,
      );
    }
  });

  const totals = lines.reduce(
    (total, line) => ({
      baselineCost:
        total.baselineCost +
        line.plan.result.baselineCost,

      optimizedCost:
        total.optimizedCost +
        line.plan.result.optimizedCost,

      monthlySavings:
        total.monthlySavings +
        line.plan.result.monthlySavings,

      annualSavings:
        total.annualSavings +
        line.plan.result.annualSavings,
    }),
    {
      baselineCost: 0,
      optimizedCost: 0,
      monthlySavings: 0,
      annualSavings: 0,
    },
  );

  const savingsPercentage =
    totals.baselineCost > 0
      ? (totals.monthlySavings / totals.baselineCost) * 100
      : 0;

  return {
    calculatedOn: asOf,
    lines,

    totals: {
      ...totals,
      savingsPercentage,
    },
  };
}

export type WorkloadReport = ReturnType<
  typeof calculateWorkloadReport
>;