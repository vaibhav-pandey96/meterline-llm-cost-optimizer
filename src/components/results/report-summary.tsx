import { Card } from "@/components/ui/card";
import { MODEL_CATALOGUE } from "@/lib/pricing";

import type { WorkloadReport } from "@/lib/cost-engine/report";

interface ReportSummaryProps {
  report: WorkloadReport;
}

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

export default function ReportSummary({
  report,
}: ReportSummaryProps) {
  const { totals, lines } = report;

  return (
    <section
      aria-label="Optimization results"
      aria-live="polite"
      className="space-y-6 border-t pt-8"
    >
      <div>
        <h2 className="text-2xl font-bold">
          Your optimization results
        </h2>

        <p className="text-sm text-muted-foreground">
          Estimated savings across {lines.length} workload(s).
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: "Current monthly cost",
            value: totals.baselineCost,
          },
          {
            label: "Optimized monthly cost",
            value: totals.optimizedCost,
          },
          {
            label: "Monthly savings",
            value: totals.monthlySavings,
          },
          {
            label: "Annual savings",
            value: totals.annualSavings,
          },
        ].map((item, index) => (
          <Card key={item.label} className="gap-2 p-5">
            <p className="text-sm text-muted-foreground">
              {item.label}
            </p>

            <p
              className={`text-2xl font-bold ${
                index >= 2 ? "text-emerald-600" : ""
              }`}
            >
              {currencyFormatter.format(item.value)}
            </p>
          </Card>
        ))}
      </div>

      <div className="rounded-lg border bg-background p-4">
        <p className="font-semibold">
          {totals.savingsPercentage.toFixed(2)}% potential
          cost reduction
        </p>

        <p className="mt-1 text-sm text-muted-foreground">
          Estimates are based on published token prices and
          workload assumptions.
        </p>
      </div>

      <h3 className="text-lg font-semibold">
        Workload breakdown
      </h3>

      {lines.map(({ workload, plan }) => {
        const currentModel = MODEL_CATALOGUE.find(
          (model) => model.id === workload.modelId,
        );

        return (
          <Card key={workload.id} className="space-y-4 p-5">
            <div>
              <h4 className="font-semibold">
                {workload.name}
              </h4>

              <p className="text-sm text-muted-foreground">
                Current model:{" "}
                {currentModel?.name ?? workload.modelId}
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <p className="text-sm text-muted-foreground">
                  Current cost
                </p>

                <p className="font-semibold">
                  {currencyFormatter.format(
                    plan.result.baselineCost,
                  )}
                </p>
              </div>

              <div>
                <p className="text-sm text-muted-foreground">
                  Optimized cost
                </p>

                <p className="font-semibold">
                  {currencyFormatter.format(
                    plan.result.optimizedCost,
                  )}
                </p>
              </div>

              <div>
                <p className="text-sm text-muted-foreground">
                  Monthly savings
                </p>

                <p className="font-semibold text-emerald-600">
                  {currencyFormatter.format(
                    plan.result.monthlySavings,
                  )}
                </p>
              </div>
            </div>

            <div className="border-t pt-4">
              <p className="text-sm font-medium">
                Recommended model allocation
              </p>

              <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
                {plan.config.allocations.map((allocation) => {
                  const model = MODEL_CATALOGUE.find(
                    (item) => item.id === allocation.modelId,
                  );

                  return (
                    <li key={allocation.modelId}>
                      {model?.name ?? allocation.modelId}
                      {" — "}
                      {(allocation.trafficShare * 100).toFixed(0)}%
                      of traffic
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="flex flex-wrap gap-2 text-xs">
              {plan.config.enableCaching && (
                <span className="rounded-md bg-muted px-2 py-1">
                  Prompt caching
                </span>
              )}

              {plan.config.enableBatching && (
                <span className="rounded-md bg-muted px-2 py-1">
                  Batch processing
                </span>
              )}
            </div>
          </Card>
        );
      })}

      <p className="text-xs text-muted-foreground">
        Actual savings depend on production usage, model
        quality, and provider pricing. Meterline committed-capacity
        discounts are not included in this estimate.
      </p>
    </section>
  );
}