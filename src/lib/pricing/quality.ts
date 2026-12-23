import type {
  ModelTier,
  TaskQuality,
  WorkloadTask,
} from "./types";

type QualityMap = Partial<Record<WorkloadTask, TaskQuality>>;

function evidence(
  tasks: WorkloadTask[],
  tier: ModelTier,
  reason: string,
  sourceUrl: string,
): QualityMap {
  const result: QualityMap = {};

  for (const task of tasks) {
    result[task] = {
      tier,
      reason,
      sourceUrl,
    };
  }

  return result;
}

const OPENAI_GUIDE =
  "https://developers.openai.com/api/docs/guides/model-selection";

export const MODEL_QUALITY: Partial<Record<string, QualityMap>> = {
  // OpenAI

  "gpt-6.3-astra": {
    ...evidence(
      ["code-generation", "agentic"],
      "frontier",
      "Recommended for complex software engineering and multi-step reasoning.",
      OPENAI_GUIDE,
    ),
    ...evidence(
      ["summarization", "rag"],
      "balanced",
      "Advanced research and document-analysis capability; task-specific evaluation is still required.",
      OPENAI_GUIDE,
    ),
  },

  "gpt-6.2-sol": {
    ...evidence(
      ["chat", "summarization", "code-generation", "agentic"],
      "balanced",
      "Provider recommends Sol for general workflows, document creation and coding.",
      OPENAI_GUIDE,
    ),
  },

  "gpt-6-luna": {
    ...evidence(
      ["classification"],
      "balanced",
      "Recommended for extraction and routine request triage.",
      OPENAI_GUIDE,
    ),
    ...evidence(
      ["chat", "summarization"],
      "economy",
      "Suitable candidate for simple, bounded and repetitive language tasks.",
      OPENAI_GUIDE,
    ),
  },

  // Anthropic

  "claude-fable-5-2": {
    ...evidence(
      ["agentic"],
      "frontier",
      "Designed for complex reasoning and long-horizon agent workflows.",
      "https://platform.claude.com/docs/en/models/fable-5-2/overview",
    ),
    ...evidence(
      ["summarization", "rag"],
      "balanced",
      "Supports research and document analysis; suitability depends on the retrieval pipeline.",
      "https://platform.claude.com/docs/en/models/fable-5-2/overview",
    ),
  },

  "claude-sonnet-5-6": evidence(
    ["chat", "summarization", "code-generation", "agentic"],
    "balanced",
    "Designed for scoped coding, content creation and enterprise workflows.",
    "https://platform.claude.com/docs/en/models/sonnet-5-6/overview",
  ),

  "claude-haiku-5-5": {
    ...evidence(
      ["classification"],
      "balanced",
      "Specifically designed for high-volume classification and extraction.",
      "https://platform.claude.com/docs/en/models/haiku-5-5/overview",
    ),
    ...evidence(
      ["chat", "summarization"],
      "economy",
      "Candidate for simple latency-sensitive language workloads.",
      "https://platform.claude.com/docs/en/models/haiku-5-5/overview",
    ),
  },

  // Google Gemini

  "gemini-4-carbon": {
    ...evidence(
      ["code-generation", "agentic"],
      "frontier",
      "Google's advanced reasoning model for complex coding and autonomous workflows.",
      "https://aistudio.google.com/docs/models/gemini-4-carbon",
    ),
    ...evidence(
      ["rag"],
      "balanced",
      "Strong factual reasoning is a useful indicator for document question answering.",
      "https://aistudio.google.com/docs/models/gemini-4-carbon",
    ),
  },

  "gemini-4-hydrogen": evidence(
    ["code-generation", "agentic"],
    "balanced",
    "Designed for efficient everyday coding and agent workflows.",
    "https://aistudio.google.com/docs/models/gemini-4-hydrogen",
  ),

  "gemini-3.5-flash-lite": evidence(
    ["classification", "summarization"],
    "economy",
    "Optimized for document parsing and straightforward data extraction.",
    "https://aistudio.google.com/docs/models/gemini-3.5-flash-lite",
  ),

  // Mistral

  "mistral-large-4-0": evidence(
    ["chat", "classification", "rag", "agentic"],
    "balanced",
    "Supports structured output, general instructions and document Q&A.",
    "https://docs.mistral.ai/models/mistral-large-4-0",
  ),

  "mistral-5-flash": evidence(
    ["code-generation", "agentic"],
    "balanced",
    "Designed for efficient coding and agent workflows. Currently in public preview.",
    "https://docs.mistral.ai/resources/release-notes/2026-12-17-mistral-5-nano-and-flash-public-preview",
  ),

  "ministral-3b-2512": evidence(
    ["chat", "classification"],
    "economy",
    "Compact instruct model with chat and structured-output support.",
    "https://docs.mistral.ai/models/ministral-3-3b-25-12",
  ),

  // DeepSeek

  "deepseek-v4-pro": evidence(
    ["code-generation", "agentic"],
    "balanced",
    "Provider documents agent improvements and integration with coding tools.",
    "https://api-docs.deepseek.com/news/news260813/",
  ),

  "deepseek-flash": evidence(
    ["code-generation", "agentic"],
    "balanced",
    "Provider reports improvements on coding and long-horizon agent benchmarks.",
    "https://api-docs.deepseek.com/news/news261214/",
  ),

  // Groq

  "qwen/qwen3.8-27b": evidence(
    ["code-generation", "agentic"],
    "balanced",
    "Provider reports strong coding and agent benchmarks. Preview availability adds risk.",
    "https://console.groq.com/docs/model/qwen/qwen3.8-27b",
  ),

  "openai/gpt-oss-120b": evidence(
    ["chat", "code-generation", "agentic"],
    "balanced",
    "Strong general reasoning and coding benchmark results in the hosted model card.",
    "https://console.groq.com/docs/model/openai/gpt-oss-120b",
  ),

  "openai/gpt-oss-20b": {
    ...evidence(
      ["chat", "classification"],
      "economy",
      "Compact reasoning model with structured-output support.",
      "https://console.groq.com/docs/model/openai/gpt-oss-20b",
    ),
    ...evidence(
      ["code-generation"],
      "balanced",
      "Provider reports 60.7% on SWE-bench Verified; suitable for evaluation on scoped coding tasks.",
      "https://console.groq.com/docs/model/openai/gpt-oss-20b",
    ),
  },
};
