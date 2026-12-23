# Model Quality Tiers — TokenPilot

## 1. Purpose

TokenPilot recommends lower-cost LLMs based on the user's workload, task type and minimum quality requirement.

Model suitability is evaluated per task rather than relying exclusively on a model's general market positioning. A smaller model may be suitable for classification or extraction without being suitable for complex reasoning or autonomous workflows.

The classifications in this document correspond to `src/lib/pricing/quality.ts`.

## 2. Quality Tier Definitions

| Tier | Description |
|---|---|
| Frontier | Suitable for complex reasoning, demanding software engineering and advanced multi-step workflows. |
| Balanced | Suitable for standard production workloads requiring reliable capabilities at a reasonable cost. |
| Economy | Suitable for simpler, repetitive and cost-sensitive workloads. |

### User Quality Requirements

| User requirement | Eligible tiers |
|---|---|
| Must stay frontier | Frontier |
| Good enough is fine | Frontier, Balanced |
| Cheapest that works | Frontier, Balanced, Economy |

The recommendation engine filters models by task suitability and minimum quality before ranking eligible alternatives by estimated monthly cost.

## 3. Classification Methodology

Model classifications are informed by:

- Official provider documentation.
- Published model capabilities and recommended use cases.
- Publicly reported benchmark results.
- Engineering judgment where direct task-specific benchmarks are unavailable.

These classifications are conservative suitability estimates rather than independently measured quality guarantees.

Models without a task-specific classification are excluded from automatic replacement recommendations for that task.

## 4. Task-Specific Model Classifications

### OpenAI

| Model | Task types | Quality tier | Reason |
|---|---|---|---|
| GPT-6.3 Astra | Code generation, Agentic | Frontier | Suitable for demanding software engineering and complex multi-step reasoning. |
| GPT-6.3 Astra | Summarization, RAG | Balanced | Research and document-analysis capabilities indicate potential suitability. |
| GPT-6.2 Sol | Chat, Summarization, Code generation, Agentic | Balanced | General-purpose model suited to everyday coding, document creation and multi-step workflows. |
| GPT-6 Luna | Classification | Balanced | Recommended for routine extraction and request triage. |
| GPT-6 Luna | Chat, Summarization | Economy | Suitable candidate for bounded, repetitive language tasks. |

**Evidence:** https://developers.openai.com/api/docs/guides/model-selection

**Engineering judgment:** Astra's research capabilities are used as an indirect indicator of summarization and RAG suitability. Luna's classification tier reflects its recommended extraction use cases rather than its overall economy positioning.

### Anthropic

| Model | Task types | Quality tier | Reason |
|---|---|---|---|
| Claude Fable 5.2 | Agentic | Frontier | Designed for demanding reasoning and long-running agent workflows. |
| Claude Fable 5.2 | Summarization, RAG | Balanced | Research and document-analysis capabilities indicate potential suitability. |
| Claude Sonnet 5.6 | Chat, Summarization, Code generation, Agentic | Balanced | Suitable for scoped coding, content generation and general enterprise workflows. |
| Claude Haiku 5.5 | Classification | Balanced | Designed for high-volume classification and extraction. |
| Claude Haiku 5.5 | Chat, Summarization | Economy | Suitable candidate for simple, latency-sensitive language workloads. |

**Evidence:**

- Fable 5.2: https://platform.claude.com/docs/en/models/fable-5-2/overview
- Sonnet 5.6: https://platform.claude.com/docs/en/models/sonnet-5-6/overview
- Haiku 5.5: https://platform.claude.com/docs/en/models/haiku-5-5/overview

**Engineering judgment:** Haiku receives a balanced classification tier despite its economy positioning. Fable's RAG classification depends on the quality of the retrieval pipeline.

### Google Gemini

| Model | Task types | Quality tier | Reason |
|---|---|---|---|
| Gemini Carbon | Code generation, Agentic | Frontier | Advanced reasoning capabilities for complex coding and autonomous workflows. |
| Gemini Carbon | RAG | Balanced | Factual reasoning capabilities indicate potential suitability for document question answering. |
| Gemini Hydrogen | Code generation, Agentic | Balanced | Designed for efficient everyday coding and agent workflows. |
| Gemini 3.5 Flash-Lite | Classification, Summarization | Economy | Suitable candidate for straightforward document parsing and extraction. |

**Evidence:**

- Carbon: https://aistudio.google.com/docs/models/gemini-4-carbon
- Hydrogen: https://aistudio.google.com/docs/models/gemini-4-hydrogen
- Flash-Lite: https://aistudio.google.com/docs/models/gemini-3.5-flash-lite

**Engineering judgment:** Factual reasoning is used as an indirect indicator of RAG suitability. Flash-Lite is restricted to simpler workloads in the current recommendation catalogue.

### Mistral

| Model | Task types | Quality tier | Reason |
|---|---|---|---|
| Mistral Large 4 | Chat, Classification, RAG, Agentic | Balanced | General instruction-following, structured output and document question-answering capabilities. |
| Mistral 5 Flash | Code generation, Agentic | Balanced | Designed for efficient coding and agent workflows. |
| Ministral 3 (3B) | Chat, Classification | Economy | Compact instruction model with structured-output support. |

**Evidence:**

- Mistral Large 4: https://docs.mistral.ai/models/mistral-large-4-0
- Mistral 5 Flash: https://docs.mistral.ai/resources/release-notes/2026-12-17-mistral-5-nano-and-flash-public-preview
- Ministral 3 (3B): https://docs.mistral.ai/models/ministral-3-3b-25-12

**Engineering judgment:** Mistral Large 4 is conservatively classified as balanced for the selected tasks. Mistral 5 Flash is a preview model and introduces availability and stability risks.

### DeepSeek

| Model | Task types | Quality tier | Reason |
|---|---|---|---|
| DeepSeek V4 Pro | Code generation, Agentic | Balanced | Provider-reported agent improvements and coding-tool integration. |
| DeepSeek V4.1 Flash | Code generation, Agentic | Balanced | Provider-reported improvements on coding and long-horizon agent benchmarks. |

**Evidence:**

- V4 Pro: https://api-docs.deepseek.com/news/news260813/
- V4.1 Flash: https://api-docs.deepseek.com/news/news261214/

**Engineering judgment:** Both models are conservatively classified as balanced for the selected tasks. Their classifications do not imply equivalent performance on every coding or agentic workload.

### Groq — Hosted Open-Weight Models

| Model | Task types | Quality tier | Reason |
|---|---|---|---|
| Qwen 3.8 27B | Code generation, Agentic | Balanced | Provider-reported coding and agent capabilities. Preview availability adds risk. |
| GPT-OSS 120B | Chat, Code generation, Agentic | Balanced | General reasoning and coding capabilities supported by hosted model documentation. |
| GPT-OSS 20B | Chat, Classification | Economy | Compact reasoning model with structured-output capabilities. |
| GPT-OSS 20B | Code generation | Balanced | Groq reports 60.7% on SWE-bench Verified, supporting evaluation for scoped coding tasks. |

**Evidence:**

- Qwen 3.8 27B: https://console.groq.com/docs/model/qwen/qwen3.8-27b
- GPT-OSS 120B: https://console.groq.com/docs/model/openai/gpt-oss-120b
- GPT-OSS 20B: https://console.groq.com/docs/model/openai/gpt-oss-20b

**Engineering judgment:** GPT-OSS 20B receives a balanced coding classification despite its economy positioning. Its reported benchmark performance is evidence of coding capability, not a guarantee of equivalent production performance.

## 5. Recommendation Rules

The deterministic recommendation engine:

1. Identifies the user's current model and baseline cost.
2. Filters out inactive models.
3. Checks whether each candidate supports the requested task.
4. Checks pricing validity and applicable token limits.
5. Requires task-specific quality evidence.
6. Rejects candidates below the user's minimum quality requirement.
7. Calculates the monthly cost of eligible alternatives.
8. Excludes alternatives that do not reduce baseline costs.
9. Returns up to three alternatives ordered by estimated monthly cost.

No LLM is involved in the recommendation process.

## 6. Routing Assumptions

TokenPilot evaluates partial traffic routing as an alternative to complete model replacement.

The routing scenario assumes:

- 30% of requests are sufficiently simple for a qualifying cheaper model.
- 70% of requests remain on the original model.

The 30% split is an illustrative engineering assumption, not a measured workload statistic.

Complete replacement and partial routing are evaluated separately to prevent double-counting model-switch savings.

Production routing would require workload-specific evaluation, complexity detection and monitoring of quality regressions.

## 7. Trade-offs and Limitations

- Provider-reported benchmarks may use different evaluation conditions and reasoning settings.
- Structured-output support alone does not establish classification accuracy.
- General reasoning benchmarks do not directly measure summarization or RAG quality.
- RAG performance also depends on retrieval quality, context selection and grounding.
- Agentic performance depends on tool reliability, planning and error recovery.
- Preview models may introduce availability and stability risks.
- Task-specific classifications are engineering judgments, not universal model rankings.
- Missing task classifications indicate insufficient evidence, not necessarily an incapable model.
- TokenPilot does not independently benchmark every model.
- Evidence links and model availability should be rechecked before submission and future catalogue updates.

Users should validate recommended models against representative production inputs before migrating workloads.

## 8. Source of Truth

- Quality classifications: `src/lib/pricing/quality.ts`
- Pricing catalogue: `src/lib/pricing/catalogue.ts`
- Recommendation logic: `src/lib/cost-engine/recommendations.ts`
- Optimization planner: `src/lib/cost-engine/planner.ts`
- Pricing evidence: `PRICING_SOURCES.md`

The documentation and implementation should remain synchronized whenever model classifications or pricing data change.