# Pricing Sources — TokenPilot

**Pricing snapshot:** 2026-12-23  
**Currency:** USD  
**Unit:** Per one million tokens, unless otherwise specified.

TokenPilot uses a deterministic pricing catalogue maintained in `src/lib/pricing/catalogue.ts`. Pricing estimates use standard paid API rates rather than free-tier allowances or negotiated enterprise contracts.

## OpenAI

Official source: https://developers.openai.com/api/docs/pricing

Checked: 2026-12-23

| Model | Input | Output | Cache read | 30-minute cache write |
|---|---:|---:|---:|---:|
| gpt-6.3-astra | $8.00 | $40.00 | $0.40 | $10.00 |
| gpt-6.2-sol | $2.00 | $10.00 | $0.10 | $2.50 |
| gpt-6-luna | $0.10 | $0.50 | $0.01 | $0.125 |

### Pricing conditions

- The catalogue uses short-context standard pricing for requests containing up to 272,000 input tokens.
- Higher-context pricing is outside the current calculation scope.
- The engine models a 50% batch discount on eligible input and output tokens.
- The cache model uses a 30-minute retention period and a minimum repeated prefix of 1,024 tokens.

## Anthropic

Official source: https://platform.claude.com/docs/en/about-claude/pricing

Checked: 2026-12-23

| Model | Input | Output | Cache read | 5-minute cache write |
|---|---:|---:|---:|---:|
| claude-fable-5-2 | $8.00 | $40.00 | $0.20 | $10.00 |
| claude-sonnet-5-6 | $2.00 | $10.00 | $0.10 | $2.50 |
| claude-haiku-5-5 | $0.10 | $0.50 | $0.01 | $0.125 |

### Pricing conditions

- Batch processing reduces eligible input and output token costs by 50%.
- The engine uses five-minute cache-write pricing.
- Claude Haiku 5.5 rates apply to requests containing up to 100,000 input tokens.
- Higher-context Haiku pricing is excluded.
- The catalogue currently uses a 512-token minimum cache prefix. Model-specific minimums require separate verification.

## Google Gemini

Official source: https://aistudio.google.com/docs/pricing

Pricing snapshot: 2026-12-23

| Model | Input | Output | Cache read |
|---|---:|---:|---:|
| gemini-4-carbon | $4.00 | $20.00 | $0.20 |
| gemini-4-hydrogen | $1.50 | $7.50 | $0.075 |
| gemini-3.5-flash-lite | $0.30 | $2.50 | $0.03 |

### Pricing conditions

- The catalogue models a 50% batch discount.
- Gemini Carbon and Hydrogen use implicit caching.
- The catalogue uses a 4,096-token minimum prefix for these models.
- Gemini Flash-Lite explicit cache storage is recorded at $1.00 per million tokens per hour.
- Storage-priced caching is excluded from automatic optimization because storage duration is not collected from users.
- Implicit caching without a modelled retention period is also excluded from automatic optimization.
- Gemini 4 caching prices are scheduled to change on January 12, 2027. The current catalogue applies a validity cutoff of January 11, 2027.

The Carbon rates and announced pricing change were checked against the official pricing page. Hydrogen and Flash-Lite model-specific rates require final verification.

## Mistral

Official source: https://docs.mistral.ai/inference/pricing

Checked: 2026-12-23

| Model | Input | Output | Cache read |
|---|---:|---:|---:|
| mistral-large-4-0 | $0.70 | $2.10 | $0.07 |
| mistral-5-flash | $0.21 | $0.60 | $0.025 |
| ministral-3b-2512 | $0.10 | $0.10 | Not modelled |

### Pricing conditions

- The catalogue models a 50% batch discount.
- Mistral Large 4 and Mistral 5 Flash have published cached-input rates.
- The catalogue uses a 64-token minimum cache prefix for these models.
- Automatic caching savings are excluded where cache retention cannot be estimated.
- Ministral 3 (3B) caching is not modelled.
- Mistral 5 Flash is a preview model; availability and pricing may change.

## DeepSeek

Official source: https://api-docs.deepseek.com/quick_start/pricing/

Checked: 2026-12-23

| Model | Input — peak | Output — peak | Cache hit — peak |
|---|---:|---:|---:|
| deepseek-v4-pro | $1.32 | $3.96 | $0.044 |
| deepseek-flash | $0.30 | $1.20 | $0.006 |

### Pricing conditions

- DeepSeek publishes separate peak and off-peak prices.
- Off-peak token prices are 50% lower than peak prices.
- TokenPilot uses peak pricing because the workload form does not collect request scheduling information.
- Batch discounts are not modelled.
- Cache-hit rates are recorded, but automatic caching savings are excluded without a reliable retention assumption.

### Model coverage limitation

DeepSeek's official API pricing page lists two distinct current models: DeepSeek V4 Pro and DeepSeek V4.1 Flash.

Legacy Flash model aliases are excluded because they resolve to the same underlying model. TokenPilot therefore includes two DeepSeek models rather than introducing an artificial third tier.

## Groq — Hosted Open-Weight Models

Checked: 2026-12-23

| Model | Input | Output | Cache read |
|---|---:|---:|---:|
| qwen/qwen3.8-27b | $0.80 | $4.00 | Not modelled |
| openai/gpt-oss-120b | $0.33 | $0.71 | $0.17 |
| openai/gpt-oss-20b | $0.17 | $0.36 | $0.09 |

### Official model-specific sources

- Qwen 3.8 27B: https://console.groq.com/docs/model/qwen/qwen3.8-27b
- GPT-OSS 120B: https://console.groq.com/docs/model/openai/gpt-oss-120b
- GPT-OSS 20B: https://console.groq.com/docs/model/openai/gpt-oss-20b

### Pricing conditions

- The catalogue models a 50% batch discount for GPT-OSS models.
- Qwen caching and batch savings are excluded.
- GPT-OSS caching estimates use a 120-minute retention assumption.
- A conservative minimum repeated prefix of 1,024 tokens is used.
- Cache misses are charged at standard input rates.
- Batch and caching discounts are applied to separate traffic segments.
- Qwen 3.8 27B is a preview model.

## Cost Calculation Methodology

### Baseline cost

Monthly input tokens = monthly requests × average input tokens.

Monthly output tokens = monthly requests × average output tokens.

Monthly cost = (monthly input tokens × input price + monthly output tokens × output price) / 1,000,000.

### Optimization order

1. Calculate the original workload's monthly cost.
2. Evaluate eligible model replacements.
3. Evaluate traffic routing as an alternative to complete replacement.
4. Apply prompt caching to eligible non-batch traffic.
5. Apply batch discounts to eligible batch traffic.
6. Apply the hypothetical committed-capacity discount to the remaining eligible spend.

This order prevents savings from being counted twice and ensures caching and batching are calculated using the allocated model's pricing.

## Meterline Committed-Capacity Discount

The assignment specifies a hypothetical flat 20% committed-capacity discount.

Source: Meterline Web Development Intern Assignment, page 3, Cost Engine.

This is an assignment assumption, not a published commercial offer or a universal provider discount.

The automatic planner excludes this discount by default. It can be enabled separately to demonstrate potential additional savings through Meterline.

## Modelling Assumptions

- A routing scenario sends 30% of requests to a qualifying cheaper model while retaining 70% on the original model.
- The routing split is an illustrative estimate because actual request-complexity distributions are unavailable.
- Cache estimates assume one reusable prefix per allocated model and periodic refreshes over a 30-day month.
- Cache reads and writes are accounted for separately.
- Batch processing is restricted to requests that can tolerate a completion window of up to 24 hours.
- Annual savings are calculated as monthly savings multiplied by 12.
- Token consumption is assumed to remain constant when switching models.

## Limitations and Verification

- Pricing is maintained as a dated snapshot rather than retrieved dynamically.
- Published prices, preview-model availability and service conditions may change.
- Average token counts cannot fully represent request-level pricing thresholds.
- Taxes, infrastructure costs, tool calls, embeddings and other non-token charges are excluded.
- Storage-priced caching and caching without sufficient retention information are conservatively excluded from automatic optimization.
- Provider-specific cache thresholds, retention periods and batch eligibility require final verification against feature documentation before submission.
- Savings are estimates, not guaranteed reductions in production API bills.