import WorkloadForm from "@/components/workload/workload-form";

export default function Home() {
  return (
    <main className="min-h-screen bg-muted/30">
      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <span className="text-xl font-bold tracking-tight">
            Token<span className="text-emerald-600">Pilot</span>
          </span>

          <span className="text-sm text-muted-foreground">
            LLM Cost Optimizer
          </span>
        </div>
      </header>

      <section className="mx-auto max-w-4xl px-4 pb-16 pt-12 sm:px-6">
        <div className="mb-10 space-y-4 text-center">
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
            Stop overpaying for LLMs.
          </h1>

          <p className="mx-auto max-w-xl text-base text-muted-foreground sm:text-lg">
            Discover cheaper models, caching opportunities,
            and smarter pricing strategies for your AI workloads.
          </p>
        </div>

        <WorkloadForm />
      </section>
    </main>
  );
}