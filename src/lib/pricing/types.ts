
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

export type ModelTier = "frontier" | "balanced" | "economy";

export interface TokenRates {
  inputPerMillion: number;
  outputPerMillion: number;
}

export interface CachePricing {
  readInputPerMillion: number;
  writeInputPerMillion?: number;
  writeTtlMinutes?: number;
}

export interface BatchPricing {
  supported: boolean;
  inputMultiplier?: number;
  outputMultiplier?: number;
  completionWindowHours?: number;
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

  sourceUrl: string;
  lastVerified: string;
  notes?: string;
  active: boolean;
}