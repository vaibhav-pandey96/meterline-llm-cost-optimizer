# Build Log — TokenPilot

## Day 1 — 2026-12-22

**Hours worked:** [1 hour]

**Shipped today:**
- Initialized Next.js with TypeScript.
- Configured Tailwind CSS v4.
- Installed Vitest and testing dependencies.
- Initialized shadcn/ui with Base UI and Vega preset.
- Added reusable UI components.
- Configured TooltipProvider.
- Created the public GitHub repository and pushed the initial project setup.

**Learned:**
- Understood Next.js App Router setup.
- Explored shadcn/ui with Base UI.

**Stuck on:**
- Resolved npm dependency conflict between Vitest
  and Node.js type definitions.

**Tomorrow:**
- Configure Supabase PostgreSQL and establish database connectivity.
- Build a centralized LLM model pricing catalogue covering the required providers.
- Implement the deterministic cost calculation engine.
- Begin documenting official pricing sources and model quality tiers.
- Write initial unit tests for cost calculation logic.

## Day 2 — 2026-12-23

**Hours worked:** Approximately 6.5 hours

### Shipped today

- Configured Supabase PostgreSQL integration and database schema for reports and leads.
- Implemented server-side database connectivity and a secure health endpoint.
- Built the deterministic cost engine covering baseline costs, prompt caching, batch processing, model routing and committed-capacity discounts.
- Created a pricing catalogue containing 17 LLMs across six providers: OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek and Groq.
- Implemented task-specific model quality classifications and deterministic model recommendations.
- Built an automatic optimization planner that evaluates model replacement, traffic routing, caching and batching scenarios.
- Implemented sequential savings calculations to prevent double-counting.
- Added automated tests covering cost calculations, optimization logic, recommendations and catalogue integrity, with 60 tests passing.
- Created `PRICING_SOURCES.md` and `MODEL_TIERS.md`.
- Successfully completed ESLint, TypeScript validation and production build checks.

### Learned

- How different LLM providers structure token pricing, prompt caching and batch discounts.
- How to design a deterministic cost optimization engine without relying on LLM-generated calculations.
- How task-specific quality requirements influence model recommendations.
- How to calculate overlapping optimization opportunities without double-counting savings.
- How to integrate Supabase securely with Next.js server-side functionality.

### Stuck on

- Provider-specific caching rules and pricing conditions required additional research.
- DeepSeek's current catalogue contains only two distinct model entries, resulting in 17 models instead of the intended 18.
- Some pricing conditions and model-quality evidence require further verification before submission.
- Separate routing estimates and additional caching scenarios remain to be exposed or supported.

### Tomorrow

- Build the multi-workload input interface.
- Implement workload validation and browser-side persistence.
- Integrate the OpenAI-powered natural-language workload intake.
- Implement structured response validation using Zod.
- Allow users to review and edit AI-inferred workload parameters.
- Implement automated tests for AI response validation.
- Begin documenting prompts and AI implementation decisions in `PROMPTS.md`.


## Day 3 — 2026-12-24

**Hours worked:** Approximately 5.5 hours

**Shipped today:**
- Implemented shared workload validation using Zod.
- Built a responsive multi-workload input interface with provider and model selection.
- Implemented browser-side form persistence using LocalStorage.
- Connected the workload form to the deterministic cost engine.
- Implemented aggregated cost reports with monthly and annual savings.
- Integrated Groq-hosted OpenAI GPT-OSS 20B for natural-language workload extraction using structured outputs.
- Implemented Supabase-backed rate limiting and atomic budget reservations.
- Added editable AI-inferred fields and graceful fallback to manual input.
- Verified live multi-workload AI extraction.
- Added three AI response validation tests, bringing the total to 63 passing tests.
- Created `PROMPTS.md` and configured GitHub Actions CI.
- Successfully verified the production build.

**Learned:**
- How to integrate an LLM into a Next.js server-side API.
- How to generate and validate structured AI responses using Zod.
- How to preserve form state and prevent hydration mismatches.
- How database-backed rate limiting and budget reservations protect an AI endpoint.
- How to separate AI-based information extraction from deterministic calculations.

**Stuck on:**
- Migrated from the OpenAI API to Groq's free tier to keep development costs at zero.
- Resolved a Next.js Cache Components conflict with an explicit runtime declaration.
- Resolved HTTP 503 and AI extraction errors during API integration.
- Fixed Vitest import alias resolution using a relative import.
- Concurrent rate-limit and budget enforcement still require final verification.

**Tomorrow:**
- Build and polish the results dashboard.
- Display the top three eligible model alternatives and quality trade-offs.
- Implement the savings contribution chart.
- Display routing estimates and Meterline committed-capacity savings.
- Implement shareable reports and dynamic Open Graph previews.
- Continue pricing evidence verification and customer research.

## Day 4 — 2026-12-25

**Hours worked:** 0

**Shipped today:** No development work due to Christmas.

**Learned:** N/A

**Stuck on:** N/A

**Tomorrow:** Complete the planned Day 4 and Day 5 implementation tasks.

## Day 5 — 2026-12-26

**Hours worked:** 8

**Shipped today:**
- Finalized routing estimates and committed-capacity discount calculations.
- Implemented the results dashboard, model comparison table and savings contribution chart.
- Added conditional conversion CTAs based on estimated monthly savings.
- Implemented persistent reports in Supabase with unique public URLs.
- Added dynamic Open Graph images and Twitter/X metadata.
- Implemented lead capture with email, optional company, role and spending band.
- Added database-backed IP rate limiting for lead submissions and report creation.
- Integrated Brevo for transactional report emails.
- Deployed TokenPilot to Vercel.
- Verified production AI intake, report sharing and transactional email delivery.
- Achieved a Lighthouse performance score of 95 in incognito mode.
- Recorded accessibility, best practices and SEO scores of 100 in the initial audit.

**Learned:**
- How to generate dynamic social preview images using Next.js ImageResponse.
- How to store public report snapshots while keeping customer information private.
- How database-backed rate limiting works across serverless instances.
- How to integrate transactional email services without exposing API credentials.
- How to configure production environment variables and deploy a full-stack Next.js application.

**Stuck on:**
- Resolved an Open Graph image rendering error caused by missing flex display properties.
- Fixed a nested HTML form hydration error in the lead capture workflow.
- Resolved a JSX linting error in the conversion CTA.
- Investigated a temporary Supabase rate-limit request failure.
- Corrected production environment configuration that caused social metadata to reference localhost.

**Tomorrow:**
- Complete all mandatory engineering and entrepreneurial documentation.
- Conduct and document three genuine customer conversations.
- Capture application screenshots and record the demo video.
- Verify pricing sources, model quality evidence, automated tests and CI.
- Perform the final submission checklist and submit the assignment.