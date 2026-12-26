interface ConversionCTAProps {
  monthlySavings: number;
}

export function ConversionCTA({
  monthlySavings,
}: ConversionCTAProps) {
  const isHighSavings = monthlySavings > 1000;
  const isLowSavings = monthlySavings < 50;

  if (isHighSavings) {
    return (
      <section className="space-y-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-6">
        <h3 className="text-2xl font-bold">
          Unlock more savings with Meterline
        </h3>

        <p className="text-muted-foreground">
          Your workload has significant optimization potential.
          Meterline&apos;s committed-capacity pricing and model
          routing could help your team capture these savings.
        </p>

        <p className="font-medium">
          Request a call to discuss your LLM infrastructure
          and estimated savings.
        </p>
      </section>
    );
  }

  if (isLowSavings) {
    return (
      <section className="space-y-3 rounded-xl border bg-muted/30 p-6">
        <h3 className="text-xl font-semibold">
          Your workload is already fairly efficient
        </h3>

        <p className="text-muted-foreground">
          Based on the current pricing catalogue and your
          quality requirements, the available savings
          are limited.
        </p>

        <p className="font-medium">
          Sign up to be notified when prices drop for
          your model stack.
        </p>
      </section>
    );
  }

  return (
    <section className="space-y-3 rounded-xl border bg-card p-6">
      <h3 className="text-xl font-semibold">
        Save your optimization report
      </h3>

      <p className="text-muted-foreground">
        Keep your personalized cost breakdown, model
        recommendations and estimated savings for
        future reference.
      </p>
    </section>
  );
}