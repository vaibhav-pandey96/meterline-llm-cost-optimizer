interface ConversionCTAProps {
  monthlySavings: number;
}

export function ConversionCTA({
  monthlySavings,
}: ConversionCTAProps) {
  const isHighSavings = monthlySavings > 1000;
  const isLowSavings = monthlySavings < 50;

  const content = isHighSavings
    ? {
        title: "Unlock more savings with Meterline",
        description:
          "Your workload has significant optimization potential. Meterline's committed-capacity pricing and model routing could help your team capture these savings.",
        action: "Request a Meterline call",
      }
    : isLowSavings
      ? {
          title: "Limited additional savings identified",
          description:
            "Your estimated savings are currently below $50 per month. Get notified when prices drop for your model stack.",
          action: "Notify me when prices drop",
        }
      : {
          title: "Save your optimization report",
          description:
            "Keep your personalized cost breakdown, model recommendations and estimated savings for future reference.",
          action: "Save my report",
        };

  return (
    <section
      className={`space-y-4 rounded-xl border p-6 ${
        isHighSavings
          ? "border-emerald-500/30 bg-emerald-500/5"
          : "bg-card"
      }`}
    >
      <h3 className="text-xl font-bold">
        {content.title}
      </h3>

      <p className="text-sm text-muted-foreground">
        {content.description}
      </p>

      <a
        href="#lead-capture"
        className="inline-flex rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground"
      >
        {content.action}
      </a>
    </section>
  );
}