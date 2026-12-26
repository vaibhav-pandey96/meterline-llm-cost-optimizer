import { MODEL_CATALOGUE } from "@/lib/pricing";
import type { WorkloadReport } from "@/lib/cost-engine/report";
import { ConversionCTA } from "./conversion-cta";

interface ResultsDashboardProps {
  report: WorkloadReport;
}

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
});

function currency(value: number): string {
  return currencyFormatter.format(value);
}

function modelName(modelId: string): string {
  return (
    MODEL_CATALOGUE.find((model) => model.id === modelId)
      ?.name ?? modelId
  );
}

export function ResultsDashboard({
  report,
}: ResultsDashboardProps) {
  const { totals, lines } = report;

  const contributions = [
    {
      label: "Model downgrade",
      amount: totals.contributions.modelDowngradeSavings,
      color: "bg-blue-500",
    },
    {
      label: "Routing",
      amount: totals.contributions.routingSavings,
      color: "bg-violet-500",
    },
    {
      label: "Prompt caching",
      amount: totals.contributions.cachingSavings,
      color: "bg-emerald-500",
    },
    {
      label: "Batch processing",
      amount: totals.contributions.batchingSavings,
      color: "bg-amber-500",
    },
  ];

  const maxContribution = Math.max(
    1,
    ...contributions.map(({ amount }) => Math.abs(amount)),
  );

  const metrics = [
    {
      label: "Current monthly cost",
      value: currency(totals.baselineCost),
    },
    {
      label: "Optimized monthly cost",
      value: currency(totals.optimizedCost),
    },
    {
      label: "Monthly savings",
      value: currency(totals.monthlySavings),
    },
    {
      label: "Annual savings",
      value: currency(totals.annualSavings),
    },
  ];

  return (
    <section className="space-y-8">
      {/* Headline results */}
      <header className="space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">
          Your optimization results
        </h2>

        <p className="text-muted-foreground">
          Estimated savings across {lines.length} workload(s).
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map((metric, index) => (
          <div
            key={metric.label}
            className={`rounded-xl border p-5 ${
              index >= 2
                ? "border-emerald-500/20 bg-emerald-500/5"
                : "bg-card"
            }`}
          >
            <p className="text-sm text-muted-foreground">
              {metric.label}
            </p>

            <p
              className={`mt-2 break-words text-2xl font-bold tabular-nums ${
                index >= 2 ? "text-emerald-600" : ""
              }`}
            >
              {metric.value}
            </p>
          </div>
        ))}
      </div>

      <div className="rounded-xl border bg-card p-5">
        <p className="text-2xl font-bold text-emerald-600">
          {totals.savingsPercentage.toFixed(2)}%
          {" "}potential cost reduction
        </p>

        <div
          className="mt-4 h-3 overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-label="Estimated cost reduction"
          aria-valuenow={Math.min(
            100,
            Math.max(0, totals.savingsPercentage),
          )}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full rounded-full bg-emerald-500"
            style={{
              width: `${Math.min(
                100,
                Math.max(0, totals.savingsPercentage),
              )}%`,
            }}
          />
        </div>

        <p className="mt-3 text-sm text-muted-foreground">
          Estimates are based on published token prices
          and workload assumptions.
        </p>
      </div>

      {/* Savings contribution chart */}
      <section className="space-y-5 rounded-xl border bg-card p-6">
        <div>
          <h3 className="text-xl font-semibold">
            Where your savings come from
          </h3>

          <p className="mt-1 text-sm text-muted-foreground">
            Monthly savings contributed by each applied
            optimization lever.
          </p>
        </div>

        {contributions.map((item) => (
          <div key={item.label} className="space-y-2">
            <div className="flex items-center justify-between gap-4 text-sm">
              <span>{item.label}</span>

              <span className="font-medium tabular-nums">
                {currency(item.amount)}
              </span>
            </div>

            <div className="h-3 overflow-hidden rounded-full bg-muted">
              <div
                className={`h-full rounded-full ${
                  item.amount < 0
                    ? "bg-red-500"
                    : item.color
                }`}
                style={{
                  width: `${
                    (Math.abs(item.amount) /
                      maxContribution) *
                    100
                  }%`,
                }}
              />
            </div>
          </div>
        ))}

        <div className="flex justify-between border-t pt-4 font-semibold">
          <span>Total monthly savings</span>

          <span className="text-emerald-600">
            {currency(totals.monthlySavings)}
          </span>
        </div>

        <p className="text-xs leading-relaxed text-muted-foreground">
          Model selection and routing are evaluated first.
          Caching and batching are then applied to separate
          eligible portions of traffic to avoid double-counting.
        </p>
      </section>

      {/* Individual workloads */}
      <section className="space-y-4">
        <h3 className="text-2xl font-semibold">
          Workload breakdown
        </h3>

        {lines.map(({ workload, plan }) => {
          const { result } = plan;

          const selectedRecommendation =
            plan.recommendations.find(
              (recommendation) =>
                recommendation.modelId ===
                plan.config.allocations[0]?.modelId,
            );

          const recommendationReason =
            plan.strategy === "replace"
              ? selectedRecommendation?.reason ??
                "An eligible lower-cost model was identified."
              : plan.strategy === "route"
                ? "Keep complex requests on the current model and route an assumed 30% of simple requests to a smaller model."
                : "Retain the current model and apply cost-saving pricing levers where beneficial.";

          return (
            <article
              key={workload.id}
              className="space-y-6 rounded-xl border bg-card p-5 sm:p-6"
            >
              <div className="space-y-1">
                <h4 className="text-xl font-semibold">
                  {workload.name}
                </h4>

                <p className="text-sm text-muted-foreground">
                  Current model: {modelName(workload.modelId)}
                </p>

                <p className="text-sm text-muted-foreground">
                  {workload.monthlyRequests.toLocaleString(
                    "en-US",
                  )}{" "}
                  requests/month
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-lg bg-muted/50 p-4">
                  <p className="text-sm text-muted-foreground">
                    Current cost
                  </p>

                  <p className="mt-1 text-xl font-semibold">
                    {currency(result.baselineCost)}
                  </p>
                </div>

                <div className="rounded-lg bg-muted/50 p-4">
                  <p className="text-sm text-muted-foreground">
                    Optimized cost
                  </p>

                  <p className="mt-1 text-xl font-semibold">
                    {currency(result.optimizedCost)}
                  </p>
                </div>

                <div className="rounded-lg bg-emerald-500/5 p-4">
                  <p className="text-sm text-muted-foreground">
                    Monthly savings
                  </p>

                  <p className="mt-1 text-xl font-semibold text-emerald-600">
                    {currency(result.monthlySavings)}
                  </p>
                </div>
              </div>

              {/* Recommendation */}

              <div className="space-y-3">
                <h5 className="font-semibold">
                  Recommended model allocation
                </h5>

                {plan.config.allocations.map((allocation) => (
                  <div
                    key={allocation.modelId}
                    className="flex items-center justify-between gap-3 rounded-lg border p-3 text-sm"
                  >
                    <span className="font-medium">
                      {modelName(allocation.modelId)}
                    </span>

                    <span className="shrink-0 text-muted-foreground">
                      {Math.round(
                        allocation.trafficShare * 100,
                      )}%
                      {" "}of traffic
                    </span>
                  </div>
                ))}

                <p className="text-sm text-muted-foreground">
                  {recommendationReason}
                </p>
              </div>

              {/* Applied pricing levers */}

              <div className="flex flex-wrap gap-2">
                {result.contributions.modelDowngradeSavings >
                  0 && (
                  <span className="rounded-full bg-blue-500/10 px-3 py-1 text-xs font-medium">
                    Model replacement
                  </span>
                )}

                {result.contributions.routingSavings > 0 && (
                  <span className="rounded-full bg-violet-500/10 px-3 py-1 text-xs font-medium">
                    Intelligent routing
                  </span>
                )}

                {result.contributions.cachingSavings > 0 && (
                  <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-medium">
                    Prompt caching
                  </span>
                )}

                {result.contributions.batchingSavings > 0 && (
                  <span className="rounded-full bg-amber-500/10 px-3 py-1 text-xs font-medium">
                    Batch processing
                  </span>
                )}
              </div>

              {/* Top three model options */}

              <div className="space-y-3 border-t pt-5">
                <h5 className="font-semibold">
                  Top model alternatives
                </h5>

                <p className="text-xs text-muted-foreground">
                  Model replacement estimates before other
                  pricing optimizations.
                </p>

                {plan.recommendations.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No cheaper eligible model was found for
                    your selected quality requirement.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b text-muted-foreground">
                        <tr>
                          <th
                            scope="col"
                            className="p-3 font-medium"
                          >
                            Model
                          </th>

                          <th
                            scope="col"
                            className="p-3 font-medium"
                          >
                            Monthly cost
                          </th>

                          <th
                            scope="col"
                            className="p-3 font-medium"
                          >
                            Quality tier
                          </th>

                          <th
                            scope="col"
                            className="p-3 font-medium"
                          >
                            Trade-off
                          </th>
                        </tr>
                      </thead>

                      <tbody>
                        {plan.recommendations
                          .slice(0, 3)
                          .map((recommendation) => (
                            <tr
                              key={recommendation.modelId}
                              className="border-b align-top last:border-b-0"
                            >
                              <td className="min-w-36 p-3 font-medium">
                                {recommendation.modelName}
                              </td>

                              <td className="whitespace-nowrap p-3">
                                {currency(
                                  recommendation.monthlyCost,
                                )}
                              </td>

                              <td className="p-3 capitalize">
                                {recommendation.qualityTier}
                              </td>

                              <td className="min-w-52 p-3 text-muted-foreground">
                                {recommendation.reason}

                                {" "}Validate output quality
                                before migrating.

                                <a
                                  href={
                                    recommendation.qualitySourceUrl
                                  }
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="mt-1 block text-blue-600 underline"
                                >
                                  Quality evidence
                                </a>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Separate routing scenario */}

              {plan.routingAlternative && (
                <div className="space-y-2 rounded-lg border border-violet-500/20 bg-violet-500/5 p-4">
                  <h5 className="font-semibold">
                    Alternative: gradual model routing
                  </h5>

                  <p className="text-sm text-muted-foreground">
                    Route 30% of assumed simpler requests to{" "}
                    {modelName(
                      plan.routingAlternative.modelId,
                    )}
                    {" "}while retaining 70% on{" "}
                    {modelName(workload.modelId)}.
                  </p>

                  <p className="font-semibold text-emerald-600">
                    {currency(
                      plan.routingAlternative.result
                        .monthlySavings,
                    )}
                    {" "}/month potential routing savings
                  </p>

                  <p className="text-xs text-muted-foreground">
                    Standalone alternative. Not added to
                    the selected optimization plan.
                  </p>
                </div>
              )}

              {/* Assumptions */}

              <details className="rounded-lg border p-4">
                <summary className="cursor-pointer text-sm font-medium">
                  Calculation assumptions
                </summary>

                <ul className="mt-3 list-disc space-y-2 pl-5 text-xs leading-relaxed text-muted-foreground">
                  {plan.assumptions.map((assumption) => (
                    <li key={assumption}>
                      {assumption}
                    </li>
                  ))}
                </ul>
              </details>
            </article>
          );
        })}
      </section>

      {/* Meterline discount */}

      <section className="space-y-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-6">
        <h3 className="text-xl font-semibold">
          Additional savings with Meterline
        </h3>

        <p className="text-sm text-muted-foreground">
          Estimated committed-capacity savings assuming a
          flat 20% discount on all remaining optimized spend.
        </p>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <p className="text-sm text-muted-foreground">
              Additional monthly savings
            </p>

            <p className="text-2xl font-bold text-emerald-600">
              {currency(
                totals.meterlineAdditionalMonthlySavings,
              )}
            </p>
          </div>

          <div>
            <p className="text-sm text-muted-foreground">
              Additional annual savings
            </p>

            <p className="text-2xl font-bold text-emerald-600">
              {currency(
                totals.meterlineAdditionalAnnualSavings,
              )}
            </p>
          </div>

          <div>
            <p className="text-sm text-muted-foreground">
              Monthly cost with Meterline
            </p>

            <p className="text-2xl font-bold">
              {currency(totals.meterlineMonthlyCost)}
            </p>
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          Illustrative discount scenario, not a guaranteed
          commercial offer.
        </p>
        
      </section>
      <ConversionCTA monthlySavings={totals.monthlySavings} />
    </section>
  );
}