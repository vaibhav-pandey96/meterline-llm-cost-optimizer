"use client";

import { useState, type FormEvent } from "react";

interface LeadCaptureProps {
  monthlySavings: number;
  getPublicId: () => Promise<string>;
}

export function LeadCapture({
  monthlySavings,
  getPublicId,
}: LeadCaptureProps) {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [emailAccepted, setEmailAccepted] = useState(false);
  const [error, setError] = useState("");

  const isHighSavings = monthlySavings > 1000;
  const isLowSavings = monthlySavings < 50;

  const buttonLabel = isHighSavings
    ? "Request a Meterline call"
    : isLowSavings
      ? "Notify me when prices drop"
      : "Save my report";

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (loading || success) return;

    const formData = new FormData(event.currentTarget);

    setLoading(true);
    setError("");

    try {
      const publicId = await getPublicId();

      const response = await fetch("/api/leads", {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          publicId,

          email: formData.get("email"),

          companyName:
            formData.get("companyName") || undefined,

          role:
            formData.get("role") || undefined,

          monthlySpendBand:
            formData.get("monthlySpendBand") ||
            undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error ?? "Unable to save your report.",
        );
      }

      setEmailAccepted(data.emailStatus === "accepted");
      setSuccess(true);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  const inputClassName =
    "w-full rounded-lg border bg-background px-3 py-2.5 text-sm";

  return (
    <section
      id="lead-capture"
      className="scroll-mt-6 space-y-5 rounded-xl border bg-card p-6"
    >
      <div className="space-y-2">
        <h3 className="text-xl font-semibold">
          {buttonLabel}
        </h3>

        <p className="text-sm text-muted-foreground">
          Enter your email to receive your optimization
          report. Additional details are optional.
        </p>
      </div>

      {success ? (
        <div
          role="status"
          className="space-y-2 rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-4"
        >
          <p className="font-semibold text-emerald-600">
            Details saved successfully!
          </p>

          <p className="text-sm text-muted-foreground">
            {isHighSavings
              ? "Your request for a Meterline call has been recorded."
              : isLowSavings
                ? "Your interest in price-drop notifications has been recorded."
                : "Your optimization report has been saved."}
          </p>

          <p className="text-sm text-muted-foreground">
            {emailAccepted
              ? "Your report email has been submitted for delivery. Please check your inbox or spam folder."
              : "Your report has been saved, but we could not send the email. You can still access it using the shareable link below."}
          </p>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="space-y-4"
        >
          <div className="space-y-2">
            <label
              htmlFor="lead-email"
              className="text-sm font-medium"
            >
              Email address *
            </label>

            <input
              id="lead-email"
              name="email"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              maxLength={254}
              required
              className={inputClassName}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label
                htmlFor="lead-company"
                className="text-sm font-medium"
              >
                Company (optional)
              </label>

              <input
                id="lead-company"
                name="companyName"
                type="text"
                placeholder="Your company"
                autoComplete="organization"
                maxLength={100}
                className={inputClassName}
              />
            </div>

            <div className="space-y-2">
              <label
                htmlFor="lead-role"
                className="text-sm font-medium"
              >
                Role (optional)
              </label>

              <input
                id="lead-role"
                name="role"
                type="text"
                placeholder="Software Engineer"
                autoComplete="organization-title"
                maxLength={100}
                className={inputClassName}
              />
            </div>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="lead-spend"
              className="text-sm font-medium"
            >
              Monthly LLM spend (optional)
            </label>

            <select
              id="lead-spend"
              name="monthlySpendBand"
              defaultValue=""
              className={inputClassName}
            >
              <option value="">
                Select spending range
              </option>

              <option value="under-100">
                Under $100
              </option>

              <option value="100-500">
                $100 – $500
              </option>

              <option value="500-1000">
                $500 – $1,000
              </option>

              <option value="1000-5000">
                $1,000 – $5,000
              </option>

              <option value="5000-plus">
                Above $5,000
              </option>
            </select>
          </div>

          <p className="text-xs leading-relaxed text-muted-foreground">
            Your contact information is stored privately
            and is never included in the public report.

            {isLowSavings &&
              " By submitting, you are requesting price-drop notifications."}

            {isHighSavings &&
              " By submitting, you are requesting contact from Meterline."}
          </p>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-primary px-4 py-3 text-sm font-medium text-primary-foreground disabled:opacity-50 sm:w-auto"
          >
            {loading ? "Saving and emailing..." : buttonLabel}
          </button>

          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}
        </form>
      )}
    </section>
  );
}