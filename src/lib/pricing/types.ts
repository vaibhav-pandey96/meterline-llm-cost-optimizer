export type Provider =
  | "openai"
  | "anthropic"
  | "google"
  | "deepseek"
  | "mistral"
  | "groq";

export type WorkloadTask =
  | "chat"
  | "classification"
  | "summarization"
  | "code-generation"
  | "rag"
  | "agentic";

export type ModelTier =
  | "frontier"
  | "balanced"
  | "economy";

export interface TokenRates {
  inputPerMillion: number;
  outputPerMillion: number;
}

export interface CachePricing {
  readInputPerMillion: number;
  writeInputPerMillion?: number;
  writeTtlMinutes?: number;

  minPrefixTokens?: number;
  storagePerMillionTokensPerHour?: number;
}

export interface BatchPricing {
  supported: boolean;
  inputMultiplier?: number;
  outputMultiplier?: number;
  completionWindowHours?: number;
}

export interface TaskQuality {
  tier: ModelTier;
  reason: string;
  sourceUrl: string;
}

export interface PricingConditions {
  maxInputTokensAtListedRate?: number;
  timeOfDay?: "peak" | "off-peak" | "all-day";
  validThrough?: string;
  description?: string;
}

export interface ModelPricing {
  id: string;
  name: string;
  provider: Provider;

  tier: ModelTier;

  rates: TokenRates;
  cache?: CachePricing;
  batch: BatchPricing;

  supportedTasks: WorkloadTask[];

  taskQuality?: Partial<
    Record<WorkloadTask, TaskQuality>
  >;

  contextWindow?: number;
  maxOutputTokens?: number;

  pricingConditions?: PricingConditions;

  sourceUrl: string;
  lastVerified: string;
  notes?: string;
  active: boolean;
}
