import type { ModelPricing, BatchPricing } from "./types";
import { MODEL_QUALITY } from "./quality";

const LAST_VERIFIED = "2026-12-23";

const OPENAI_PRICING =
  "https://developers.openai.com/api/docs/pricing";

const ANTHROPIC_PRICING =
  "https://platform.claude.com/docs/en/about-claude/pricing";

const GOOGLE_PRICING =
  "https://aistudio.google.com/docs/pricing";

const MISTRAL_PRICING =
  "https://docs.mistral.ai/inference/pricing";

const DEEPSEEK_PRICING =
  "https://api-docs.deepseek.com/quick_start/pricing/";

const STANDARD_BATCH: BatchPricing = {
  supported: true,
  inputMultiplier: 0.5,
  outputMultiplier: 0.5,
  completionWindowHours: 24,
};

const BASE_MODEL_CATALOGUE: ModelPricing[] = [
  // =========================
  // OpenAI
  // =========================

  {
    id: "gpt-6.3-astra",
    name: "GPT-6.3 Astra",
    provider: "openai",
    tier: "frontier",

    rates: {
      inputPerMillion: 8,
      outputPerMillion: 40,
    },

    cache: {
      readInputPerMillion: 0.4,
      writeInputPerMillion: 10,
      writeTtlMinutes: 30,
      minPrefixTokens: 1024,
    },

    batch: STANDARD_BATCH,

    supportedTasks: [
      "chat",
      "classification",
      "summarization",
      "code-generation",
      "rag",
      "agentic",
    ],

    pricingConditions: {
      maxInputTokensAtListedRate: 272_000,
      description: "Standard short-context text pricing.",
    },

    sourceUrl: OPENAI_PRICING,
    lastVerified: LAST_VERIFIED,
    active: true,
  },

  {
    id: "gpt-6.2-sol",
    name: "GPT-6.2 Sol",
    provider: "openai",
    tier: "balanced",

    rates: {
      inputPerMillion: 2,
      outputPerMillion: 10,
    },

    cache: {
      readInputPerMillion: 0.1,
      writeInputPerMillion: 2.5,
      writeTtlMinutes: 30,
      minPrefixTokens: 1024,
    },

    batch: STANDARD_BATCH,

    supportedTasks: [
      "chat",
      "classification",
      "summarization",
      "code-generation",
      "rag",
      "agentic",
    ],

    pricingConditions: {
      maxInputTokensAtListedRate: 272_000,
      description: "Standard short-context text pricing.",
    },

    sourceUrl: OPENAI_PRICING,
    lastVerified: LAST_VERIFIED,
    active: true,
  },

  {
    id: "gpt-6-luna",
    name: "GPT-6 Luna",
    provider: "openai",
    tier: "economy",

    rates: {
      inputPerMillion: 0.1,
      outputPerMillion: 0.5,
    },

    cache: {
      readInputPerMillion: 0.01,
      writeInputPerMillion: 0.125,
      writeTtlMinutes: 30,
      minPrefixTokens: 1024,
    },

    batch: STANDARD_BATCH,

    supportedTasks: [
      "chat",
      "classification",
      "summarization",
    ],

    pricingConditions: {
      maxInputTokensAtListedRate: 272_000,
      description: "Standard short-context text pricing.",
    },

    sourceUrl: OPENAI_PRICING,
    lastVerified: LAST_VERIFIED,
    active: true,
  },

  // =========================
  // Anthropic
  // =========================

  {
    id: "claude-fable-5-2",
    name: "Claude Fable 5.2",
    provider: "anthropic",
    tier: "frontier",

    rates: {
      inputPerMillion: 8,
      outputPerMillion: 40,
    },

    cache: {
      readInputPerMillion: 0.2,
      writeInputPerMillion: 10,
      writeTtlMinutes: 5,
      minPrefixTokens: 512,
    },

    batch: STANDARD_BATCH,

    supportedTasks: [
      "chat",
      "classification",
      "summarization",
      "code-generation",
      "rag",
      "agentic",
    ],

    sourceUrl: ANTHROPIC_PRICING,
    lastVerified: LAST_VERIFIED,
    active: true,
  },

  {
    id: "claude-sonnet-5-6",
    name: "Claude Sonnet 5.6",
    provider: "anthropic",
    tier: "balanced",

    rates: {
      inputPerMillion: 2,
      outputPerMillion: 10,
    },

    cache: {
      readInputPerMillion: 0.1,
      writeInputPerMillion: 2.5,
      writeTtlMinutes: 5,
      minPrefixTokens: 512,
    },

    batch: STANDARD_BATCH,

    supportedTasks: [
      "chat",
      "classification",
      "summarization",
      "code-generation",
      "rag",
      "agentic",
    ],

    sourceUrl: ANTHROPIC_PRICING,
    lastVerified: LAST_VERIFIED,
    active: true,
  },

  {
    id: "claude-haiku-5-5",
    name: "Claude Haiku 5.5",
    provider: "anthropic",
    tier: "economy",

    rates: {
      inputPerMillion: 0.1,
      outputPerMillion: 0.5,
    },

    cache: {
      readInputPerMillion: 0.01,
      writeInputPerMillion: 0.125,
      writeTtlMinutes: 5,
      minPrefixTokens: 512,
    },

    batch: STANDARD_BATCH,

    supportedTasks: [
      "chat",
      "classification",
      "summarization",
    ],

    pricingConditions: {
      maxInputTokensAtListedRate: 100_000,
      description: "Higher rates apply above 100K input tokens.",
    },

    sourceUrl: ANTHROPIC_PRICING,
    lastVerified: LAST_VERIFIED,
    active: true,
  },


  // =========================
  // Google Gemini
  // =========================

  {
    id: "gemini-4-carbon",
    name: "Gemini Carbon",
    provider: "google",
    tier: "frontier",

    rates: {
      inputPerMillion: 4,
      outputPerMillion: 20,
    },

    cache: {
      readInputPerMillion: 0.2,
      minPrefixTokens: 4096,
    },

    batch: STANDARD_BATCH,

    supportedTasks: [
      "chat",
      "classification",
      "summarization",
      "code-generation",
      "rag",
      "agentic",
    ],

    pricingConditions: {
      validThrough: "2027-01-11",
      description:
        "Implicit caching. Cache write pricing changes on January 12, 2027.",
    },

    sourceUrl: GOOGLE_PRICING,
    lastVerified: LAST_VERIFIED,
    active: true,
  },

  {
    id: "gemini-4-hydrogen",
    name: "Gemini Hydrogen",
    provider: "google",
    tier: "balanced",

    rates: {
      inputPerMillion: 1.5,
      outputPerMillion: 7.5,
    },

    cache: {
      readInputPerMillion: 0.075,
      minPrefixTokens: 4096,
    },

    batch: STANDARD_BATCH,

    supportedTasks: [
      "chat",
      "classification",
      "summarization",
      "code-generation",
      "rag",
      "agentic",
    ],

    pricingConditions: {
      validThrough: "2027-01-11",
      description:
        "Implicit caching. Cache write pricing changes on January 12, 2027.",
    },

    sourceUrl: GOOGLE_PRICING,
    lastVerified: LAST_VERIFIED,
    active: true,
  },

  {
    id: "gemini-3.5-flash-lite",
    name: "Gemini 3.5 Flash-Lite",
    provider: "google",
    tier: "economy",

    rates: {
      inputPerMillion: 0.3,
      outputPerMillion: 2.5,
    },

    cache: {
      readInputPerMillion: 0.03,
      storagePerMillionTokensPerHour: 1,
    },

    batch: STANDARD_BATCH,

    supportedTasks: [
      "chat",
      "classification",
      "summarization",
    ],

    notes:
      "Explicit caching requires storage-cost accounting.",

    sourceUrl: GOOGLE_PRICING,
    lastVerified: LAST_VERIFIED,
    active: true,
  },

  // =========================
  // Mistral
  // =========================

  {
    id: "mistral-large-4-0",
    name: "Mistral Large 4",
    provider: "mistral",
    tier: "frontier",

    rates: {
      inputPerMillion: 0.7,
      outputPerMillion: 2.1,
    },

    cache: {
      readInputPerMillion: 0.07,
      minPrefixTokens: 64,
    },

    batch: STANDARD_BATCH,

    supportedTasks: [
      "chat",
      "classification",
      "summarization",
      "code-generation",
      "rag",
      "agentic",
    ],

    sourceUrl: MISTRAL_PRICING,
    lastVerified: LAST_VERIFIED,
    active: true,
  },

  {
    id: "mistral-5-flash",
    name: "Mistral 5 Flash",
    provider: "mistral",
    tier: "balanced",

    rates: {
      inputPerMillion: 0.21,
      outputPerMillion: 0.6,
    },

    cache: {
      readInputPerMillion: 0.025,
      minPrefixTokens: 64,
    },

    batch: STANDARD_BATCH,

    supportedTasks: [
      "chat",
      "classification",
      "summarization",
      "code-generation",
      "rag",
      "agentic",
    ],

    notes: "Public preview model released on December 17, 2026.",

    sourceUrl: MISTRAL_PRICING,
    lastVerified: LAST_VERIFIED,
    active: true,
  },

  {
    id: "ministral-3b-2512",
    name: "Ministral 3 (3B)",
    provider: "mistral",
    tier: "economy",

    rates: {
      inputPerMillion: 0.1,
      outputPerMillion: 0.1,
    },

    batch: STANDARD_BATCH,

    supportedTasks: [
      "chat",
      "classification",
      "summarization",
    ],

    notes:
      "Caching savings excluded until model-specific availability is confirmed.",

    sourceUrl: MISTRAL_PRICING,
    lastVerified: LAST_VERIFIED,
    active: true,
  },


  // =========================
  // DeepSeek
  // =========================

  {
    id: "deepseek-v4-pro",
    name: "DeepSeek V4 Pro",
    provider: "deepseek",
    tier: "frontier",

    rates: {
      inputPerMillion: 1.32,
      outputPerMillion: 3.96,
    },

    cache: {
      readInputPerMillion: 0.044,
    },

    batch: {
      supported: false,
    },

    supportedTasks: [
      "chat",
      "classification",
      "summarization",
      "code-generation",
      "rag",
      "agentic",
    ],

    pricingConditions: {
      timeOfDay: "peak",
      description:
        "Conservative peak-rate estimate. Off-peak rates are 50% lower.",
    },

    sourceUrl: DEEPSEEK_PRICING,
    lastVerified: LAST_VERIFIED,
    active: true,
  },

  {
    id: "deepseek-flash",
    name: "DeepSeek V4.1 Flash",
    provider: "deepseek",
    tier: "economy",

    rates: {
      inputPerMillion: 0.3,
      outputPerMillion: 1.2,
    },

    cache: {
      readInputPerMillion: 0.006,
    },

    batch: {
      supported: false,
    },

    supportedTasks: [
      "chat",
      "classification",
      "summarization",
      "code-generation",
      "rag",
      "agentic",
    ],

    pricingConditions: {
      timeOfDay: "peak",
      description:
        "Conservative peak-rate estimate. Off-peak rates are 50% lower.",
    },

    notes:
      "Served by DeepSeek V4.1 Flash 1214. Legacy aliases are excluded.",

    sourceUrl: DEEPSEEK_PRICING,
    lastVerified: LAST_VERIFIED,
    active: true,
  },

  // =========================
  // Groq — Hosted open-weight models
  // =========================

  {
    id: "qwen/qwen3.8-27b",
    name: "Qwen 3.8 27B",
    provider: "groq",
    tier: "frontier",

    rates: {
      inputPerMillion: 0.8,
      outputPerMillion: 4,
    },

    batch: {
      supported: false,
    },

    supportedTasks: [
      "chat",
      "classification",
      "summarization",
      "code-generation",
      "rag",
      "agentic",
    ],

    contextWindow: 131_072,
    maxOutputTokens: 16_384,

    notes:
      "Preview model. Caching and batch savings are not modelled.",

    sourceUrl:
      "https://console.groq.com/docs/model/qwen/qwen3.8-27b",

    lastVerified: LAST_VERIFIED,
    active: true,
  },

  {
    id: "openai/gpt-oss-120b",
    name: "GPT-OSS 120B",
    provider: "groq",
    tier: "balanced",

    rates: {
      inputPerMillion: 0.33,
      outputPerMillion: 0.71,
    },

    cache: {
      readInputPerMillion: 0.17,
      writeTtlMinutes: 120,
      minPrefixTokens: 1024,
    },

    batch: STANDARD_BATCH,

    supportedTasks: [
      "chat",
      "classification",
      "summarization",
      "code-generation",
      "rag",
      "agentic",
    ],

    contextWindow: 131_072,
    maxOutputTokens: 65_536,

    notes:
      "Hosted open-weight model. Batch and caching discounts do not stack. Conservative cache prefix threshold.",

    sourceUrl:
      "https://console.groq.com/docs/model/openai/gpt-oss-120b",

    lastVerified: LAST_VERIFIED,
    active: true,
  },

  {
    id: "openai/gpt-oss-20b",
    name: "GPT-OSS 20B",
    provider: "groq",
    tier: "economy",

    rates: {
      inputPerMillion: 0.17,
      outputPerMillion: 0.36,
    },

    cache: {
      readInputPerMillion: 0.09,
      writeTtlMinutes: 120,
      minPrefixTokens: 1024,
    },

    batch: STANDARD_BATCH,

    supportedTasks: [
      "chat",
      "classification",
      "summarization",
      "code-generation",
    ],

    contextWindow: 131_072,
    maxOutputTokens: 65_536,

    notes:
      "Compact hosted open-weight model. Conservative cache prefix threshold.",

    sourceUrl:
      "https://console.groq.com/docs/model/openai/gpt-oss-20b",

    lastVerified: LAST_VERIFIED,
    active: true,
  },

];

export const MODEL_CATALOGUE: ModelPricing[] =
  BASE_MODEL_CATALOGUE.map((model) => ({
    ...model,
    taskQuality: MODEL_QUALITY[model.id] ?? {},
  }));
