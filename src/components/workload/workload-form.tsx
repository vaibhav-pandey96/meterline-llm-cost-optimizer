"use client";

import {
  useState,
  useEffect,
  useSyncExternalStore,
  type FormEvent,
} from "react";

import { ShareReport } from "@/components/results/share-report";

import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";

import {
  calculateWorkloadReport,
  type WorkloadReport,
} from "@/lib/cost-engine/report";

import {
  MODEL_CATALOGUE,
  type Provider,
} from "@/lib/pricing";

import {
  workloadsSchema,
  type ValidatedWorkload,
} from "@/lib/validation/workload";

import { ResultsDashboard } from "@/components/results/results-dashboard";

import { Textarea } from "@/components/ui/textarea";

import {
  MAX_DESCRIPTION_LENGTH,
  intakeResultSchema,
  inferredFieldSchema,
  type InferredField,
} from "@/lib/validation/intake";

const PROVIDERS: { value: Provider; label: string }[] = [
  { value: "openai", label: "OpenAI" },
  { value: "anthropic", label: "Anthropic" },
  { value: "google", label: "Google Gemini" },
  { value: "mistral", label: "Mistral" },
  { value: "deepseek", label: "DeepSeek" },
  { value: "groq", label: "Groq (Open-weight)" },
];

const TASK_TYPES = [
  { value: "chat", label: "Chat" },
  { value: "classification", label: "Classification / Extraction" },
  { value: "summarization", label: "Summarization" },
  { value: "code-generation", label: "Code Generation" },
  { value: "rag", label: "RAG / Q&A" },
  { value: "agentic", label: "Agentic / Multi-step" },
] as const;

const QUALITY_REQUIREMENTS = [
  { value: "frontier", label: "Must stay frontier" },
  { value: "good-enough", label: "Good enough is fine" },
  { value: "cheapest-that-works", label: "Cheapest that works" },
] as const;

type WorkloadDraft = Omit<
  ValidatedWorkload,
  | "monthlyRequests"
  | "avgInputTokens"
  | "avgOutputTokens"
  | "repeatedInputShare"
  | "batchEligibleShare"
> & {
  provider: Provider;
  monthlyRequests: string;
  avgInputTokens: string;
  avgOutputTokens: string;
  repeatedInputShare: string;
  batchEligibleShare: string;
  inferredFields?: InferredField[];
};

const STORAGE_KEY = "tokenpilot-workloads-v1";

const draftStorageSchema = z.array(
  z.object({
    id: z.string().min(1),
    name: z.string(),

    inferredFields: z.array(inferredFieldSchema).optional(),

    provider: z.enum([
      "openai",
      "anthropic",
      "google",
      "mistral",
      "deepseek",
      "groq",
    ]),

    modelId: z.string(),

    taskType: z.enum([
      "chat",
      "classification",
      "summarization",
      "code-generation",
      "rag",
      "agentic",
    ]),

    qualityRequirement: z.enum([
      "frontier",
      "good-enough",
      "cheapest-that-works",
    ]),

    monthlyRequests: z.string(),
    avgInputTokens: z.string(),
    avgOutputTokens: z.string(),
    repeatedInputShare: z.string(),
    batchEligibleShare: z.string(),
  }),
).min(1).max(10);

function createWorkload(
  id: string,
  name: string,
): WorkloadDraft {
  return {
    id,
    name,
    provider: "openai",
    modelId: "",
    taskType: "chat",
    qualityRequirement: "good-enough",
    monthlyRequests: "",
    avgInputTokens: "",
    avgOutputTokens: "",
    repeatedInputShare: "0",
    batchEligibleShare: "0",
  };
}

function loadWorkloads(): WorkloadDraft[] {
  const fallback = [
    createWorkload("workload-1", "Workload 1"),
  ];

  try {
    const stored = localStorage.getItem(STORAGE_KEY);

    if (!stored) {
      return fallback;
    }

    const result = draftStorageSchema.safeParse(
      JSON.parse(stored),
    );

    if (!result.success) {
      return fallback;
    }

    return result.data;
  } catch {
    return fallback;
  }
}

function parseNumber(value: string): number {
  return value.trim() === "" ? NaN : Number(value);
}

const selectClassName =
  "h-10 w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-ring";

const subscribe = () => () => { };

export default function WorkloadForm() {
  const isClient = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

  if (!isClient) {
    return (
      <p role="status" className="text-sm text-muted-foreground">
        Loading workloads...
      </p>
    );
  }

  return <WorkloadFormContent />;
}

function WorkloadFormContent() {
  const [workloads, setWorkloads] =
    useState<WorkloadDraft[]>(loadWorkloads);

  const [errors, setErrors] = useState<string[]>([]);

  const [description, setDescription] = useState("");

  const [isExtracting, setIsExtracting] = useState(false);

  const [intakeError, setIntakeError] = useState("");

  const [intakeMessage, setIntakeMessage] = useState("");

  const [report, setReport] =
    useState<WorkloadReport | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(workloads),
      );
    } catch {
      // The form remains usable if browser storage is unavailable.
    }
  }, [workloads]);

  function updateWorkload(
    id: string,
    changes: Partial<WorkloadDraft>,
  ) {
    setWorkloads((previous) =>
      previous.map((workload) =>
        workload.id === id
          ? {
            ...workload,
            ...changes,

            inferredFields: (
              workload.inferredFields ?? []
            ).filter(
              (field) => !(field in changes),
            ),
          }
          : workload,
      ),
    );

    setErrors([]);
    setReport(null);
  }

  function addWorkload() {
    if (workloads.length >= 10) return;

    setWorkloads((previous) => [
      ...previous,
      createWorkload(
        crypto.randomUUID(),
        `Workload ${previous.length + 1}`,
      ),
    ]);

    setErrors([]);
    setReport(null);
  }

  function removeWorkload(id: string) {
    if (workloads.length === 1) return;

    setWorkloads((previous) =>
      previous.filter(
        (workload) => workload.id !== id,
      ),
    );

    setErrors([]);
    setReport(null);
  }


  async function handleAIExtraction() {
    if (isExtracting) return;

    setIntakeError("");
    setIntakeMessage("");

    if (description.trim().length < 10) {
      setIntakeError(
        "Please describe your workload in more detail.",
      );

      return;
    }

    const hasExistingData = workloads.some(
      (workload) =>
        workload.modelId !== "" ||
        workload.monthlyRequests !== "" ||
        workload.avgInputTokens !== "" ||
        workload.avgOutputTokens !== "",
    );

    if (
      hasExistingData &&
      !window.confirm(
        "AI extraction will replace your existing workload drafts. Continue?",
      )
    ) {
      return;
    }

    setIsExtracting(true);

    try {
      const response = await fetch("/api/intake", {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          description: description.trim(),
        }),
      });

      const payload: unknown = await response.json();

      if (!response.ok) {
        const message =
          typeof payload === "object" &&
            payload !== null &&
            "error" in payload &&
            typeof payload.error === "string"
            ? payload.error
            : "AI intake is unavailable.";

        setIntakeError(
          `${message} Your existing workloads have been preserved.`,
        );

        return;
      }

      const result = intakeResultSchema.safeParse(
        payload,
      );

      if (!result.success) {
        throw new Error("Invalid AI response");
      }

      const drafts: WorkloadDraft[] =
        result.data.workloads.map(
          ({ workload, inferredFields }) => {
            const model = MODEL_CATALOGUE.find(
              (item) => item.id === workload.modelId,
            );

            if (!model) {
              throw new Error("Unknown model");
            }

            return {
              ...workload,

              provider: model.provider,

              monthlyRequests: String(
                workload.monthlyRequests,
              ),

              avgInputTokens: String(
                workload.avgInputTokens,
              ),

              avgOutputTokens: String(
                workload.avgOutputTokens,
              ),

              repeatedInputShare: String(
                workload.repeatedInputShare * 100,
              ),

              batchEligibleShare: String(
                workload.batchEligibleShare * 100,
              ),

              inferredFields,
            };
          },
        );

      setWorkloads(drafts);
      setErrors([]);
      setReport(null);

      setIntakeMessage(
        `${drafts.length} workload(s) extracted. Review the values marked "AI inferred" before calculating savings.`,
      );
    } catch {
      setIntakeError(
        "AI extraction failed. You can still enter your workloads manually.",
      );
    } finally {
      setIsExtracting(false);
    }
  }

  function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setErrors([]);
    setReport(null);

    const formattedWorkloads = workloads.map(
      (workload) => ({
        id: workload.id,
        name: workload.name,
        modelId: workload.modelId,
        taskType: workload.taskType,
        qualityRequirement: workload.qualityRequirement,

        monthlyRequests: parseNumber(
          workload.monthlyRequests,
        ),

        avgInputTokens: parseNumber(
          workload.avgInputTokens,
        ),

        avgOutputTokens: parseNumber(
          workload.avgOutputTokens,
        ),

        repeatedInputShare:
          parseNumber(workload.repeatedInputShare) / 100,

        batchEligibleShare:
          parseNumber(workload.batchEligibleShare) / 100,
      }),
    );

    const result = workloadsSchema.safeParse(
      formattedWorkloads,
    );

    if (!result.success) {
      setErrors(
        result.error.issues.map((issue) => {
          const index = issue.path[0];
          const field = issue.path[1];

          return typeof index === "number"
            ? `Workload ${index + 1} — ${String(field)}: ${issue.message}`
            : issue.message;
        }),
      );

      return;
    }

    try {
      const calculatedReport = calculateWorkloadReport(
        result.data,
      );

      setReport(calculatedReport);
    } catch (error) {
      setErrors([
        error instanceof Error
          ? error.message
          : "Unable to calculate savings. Please review your workloads.",
      ]);
    }
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="space-y-6"
      >
        <Card className="space-y-4 p-5 sm:p-6">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold">
              Describe your workload
            </h2>

            <p className="text-sm text-muted-foreground">
              Describe your LLM usage in plain English, or enter
              your workload details manually below.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="workload-description">
              Workload description
            </Label>

            <Textarea
              id="workload-description"
              value={description}
              maxLength={MAX_DESCRIPTION_LENGTH}
              disabled={isExtracting}
              onChange={(event) => {
                setDescription(event.target.value);
                setIntakeError("");
                setIntakeMessage("");
              }}
              className="min-h-32 resize-y"
              placeholder="We run a customer support chatbot with 40,000 monthly requests, a long system prompt, and a nightly ticket classification job..."
              aria-describedby="description-help"
            />

            <div
              id="description-help"
              className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground"
            >
              <span>
                Do not include API keys or confidential data.
              </span>

              <span>
                {description.length}/{MAX_DESCRIPTION_LENGTH}
              </span>
            </div>
          </div>

          <Button
            type="button"
            className="w-full sm:w-auto"
            onClick={handleAIExtraction}
            disabled={
              isExtracting ||
              description.trim().length < 10
            }
          >
            {isExtracting
              ? "Extracting workloads..."
              : "Extract workloads with AI"}
          </Button>

          {intakeError && (
            <div
              role="alert"
              className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            >
              {intakeError}
            </div>
          )}

          {intakeMessage && (
            <div
              role="status"
              className="rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-700"
            >
              {intakeMessage}
            </div>
          )}
        </Card>

        <fieldset
          disabled={isExtracting}
          className="min-w-0 space-y-6"
        >
          <legend className="sr-only">
            Manual workload details
          </legend>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold">
                Your workloads
              </h2>

              <p className="text-sm text-muted-foreground">
                Add your current LLM usage details.
              </p>
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={addWorkload}
              disabled={workloads.length >= 10}
            >
              + Add workload
            </Button>
          </div>

          {workloads.map((workload, index) => {
            const models = MODEL_CATALOGUE.filter(
              (model) =>
                model.active &&
                model.provider === workload.provider,
            );

            return (
              <Card
                key={workload.id}
                className="space-y-6 p-5 sm:p-6"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">
                    Workload {index + 1}
                  </h3>

                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={workloads.length === 1}
                    onClick={() => removeWorkload(workload.id)}
                  >
                    Remove
                  </Button>
                </div>

                <div className="space-y-2">
                  <Label htmlFor={`${workload.id}-name`}>
                    {fieldLabel(workload, "name", "Workload name")}
                  </Label>
                  <Input
                    id={`${workload.id}-name`}
                    value={workload.name}
                    maxLength={100}
                    placeholder="e.g. Customer support chatbot"
                    onChange={(event) =>
                      updateWorkload(workload.id, {
                        name: event.target.value,
                      })
                    }
                  />
                </div>

                <div className="grid gap-5 sm:grid-cols-2">

                  {/* Provider */}
                  <div className="space-y-2">
                    <Label htmlFor={`${workload.id}-provider`}>
                      Current provider
                    </Label>

                    <select
                      id={`${workload.id}-provider`}
                      className={selectClassName}
                      value={workload.provider}
                      onChange={(event) =>
                        updateWorkload(workload.id, {
                          provider: event.target.value as Provider,
                          modelId: "",
                        })
                      }
                    >
                      {PROVIDERS.map((provider) => (
                        <option
                          key={provider.value}
                          value={provider.value}
                        >
                          {provider.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Current model */}
                  <div className="space-y-2">
                    <Label htmlFor={`${workload.id}-model`}>
                      Current model
                    </Label>

                    <select
                      id={`${workload.id}-model`}
                      className={selectClassName}
                      value={workload.modelId}
                      onChange={(event) =>
                        updateWorkload(workload.id, {
                          modelId: event.target.value,
                        })
                      }
                    >
                      <option value="">Select a model</option>

                      {models.map((model) => (
                        <option key={model.id} value={model.id}>
                          {model.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Task type */}
                  <div className="space-y-2">
                    <Label htmlFor={`${workload.id}-task`}>
                      Task type
                    </Label>

                    <select
                      id={`${workload.id}-task`}
                      className={selectClassName}
                      value={workload.taskType}
                      onChange={(event) =>
                        updateWorkload(workload.id, {
                          taskType:
                            event.target.value as WorkloadDraft["taskType"],
                        })
                      }
                    >
                      {TASK_TYPES.map((task) => (
                        <option
                          key={task.value}
                          value={task.value}
                        >
                          {task.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Quality requirement */}
                  <div className="space-y-2">
                    <Label htmlFor={`${workload.id}-quality`}>
                      Quality requirement
                    </Label>

                    <select
                      id={`${workload.id}-quality`}
                      className={selectClassName}
                      value={workload.qualityRequirement}
                      onChange={(event) =>
                        updateWorkload(workload.id, {
                          qualityRequirement:
                            event.target.value as WorkloadDraft["qualityRequirement"],
                        })
                      }
                    >
                      {QUALITY_REQUIREMENTS.map((quality) => (
                        <option
                          key={quality.value}
                          value={quality.value}
                        >
                          {quality.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Usage fields */}
                <div className="grid gap-5 sm:grid-cols-3">
                  {[
                    {
                      key: "monthlyRequests",
                      label: "Monthly requests",
                      placeholder: "40000",
                      min: 1,
                    },
                    {
                      key: "avgInputTokens",
                      label: "Average input tokens",
                      placeholder: "2000",
                      min: 1,
                    },
                    {
                      key: "avgOutputTokens",
                      label: "Average output tokens",
                      placeholder: "300",
                      min: 0,
                    },
                  ].map((field) => {
                    const key = field.key as
                      | "monthlyRequests"
                      | "avgInputTokens"
                      | "avgOutputTokens";

                    return (
                      <div key={key} className="space-y-2">
                        <Label htmlFor={`${workload.id}-${key}`}>
                          {fieldLabel(workload, key, field.label)}
                        </Label>

                        <Input
                          id={`${workload.id}-${key}`}
                          type="number"
                          min={field.min}
                          step={1}
                          value={workload[key]}
                          placeholder={field.placeholder}
                          onChange={(event) =>
                            updateWorkload(workload.id, {
                              [key]: event.target.value,
                            })
                          }
                        />
                      </div>
                    );
                  })}
                </div>

                {/* Caching and batching */}
                <div className="grid gap-5 border-t pt-5 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor={`${workload.id}-cache`}>
                      Repeated input prefix (%)
                    </Label>

                    <Input
                      id={`${workload.id}-cache`}
                      type="number"
                      min={0}
                      max={100}
                      value={workload.repeatedInputShare}
                      onChange={(event) =>
                        updateWorkload(workload.id, {
                          repeatedInputShare: event.target.value,
                        })
                      }
                    />

                    <p className="text-xs text-muted-foreground">
                      The percentage of input tokens shared across
                      requests, such as system prompts.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor={`${workload.id}-batch`}>
                      Batch-eligible requests (%)
                    </Label>

                    <Input
                      id={`${workload.id}-batch`}
                      type="number"
                      min={0}
                      max={100}
                      value={workload.batchEligibleShare}
                      onChange={(event) =>
                        updateWorkload(workload.id, {
                          batchEligibleShare: event.target.value,
                        })
                      }
                    />

                    <p className="text-xs text-muted-foreground">
                      The percentage of requests that can wait
                      up to 24 hours.
                    </p>
                  </div>
                </div>
              </Card>
            );
          })}

          {errors.length > 0 && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >
              <p className="font-semibold">
                Please correct the following:
              </p>

              <ul className="mt-2 list-disc space-y-1 pl-5">
                {errors.map((error, index) => (
                  <li key={index}>{error}</li>
                ))}
              </ul>
            </div>
          )}

          <Button type="submit" size="lg" className="w-full">
            Calculate my savings
          </Button>

          <p className="text-center text-xs text-muted-foreground">
            No account required.
          </p>

        </fieldset>
      </form>

      {report && (
        <div className="space-y-8">
          <ResultsDashboard report={report} />

          <ShareReport
            key={JSON.stringify(
              report.lines.map(({ workload }) => workload),
            )}
            workloads={report.lines.map(
              ({ workload }) => workload,
            )}
            monthlySavings={report.totals.monthlySavings}
          />
        </div>
      )}
    </div>
  );
}

function fieldLabel(
  workload: WorkloadDraft,
  field: InferredField,
  label: string,
): string {
  return workload.inferredFields?.includes(field)
    ? `${label} (AI inferred)`
    : label;
}
