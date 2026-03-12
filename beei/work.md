# Beei Work Plan

## 1. Product Foundation
- [x] Finalize Beei product statement (who, problem, outcome)
	Beei is an AI analytics operating system for founders, agencies, and analysts that turns one natural language command into multi-source, evidence-backed insights and action plans.
	Who: growth teams, agency operators, solo founders, market researchers.
	Problem: analytics work is fragmented across tools and manual research.
	Outcome: faster decisions through one command with source-cited outputs.
- [x] Define ICP (agencies, SMB founders, analysts, local businesses)
	Primary ICP: digital agencies (3-50 team size) managing multi-client reporting and strategy.
	Secondary ICP: SMB founders who need competitor and social intelligence without hiring full analyst teams.
	Tertiary ICP: independent analysts and local business operators needing regional trend insights.
- [x] Finalize value proposition: "One command -> multi-agent analytics"
	Final value proposition: "Ask once. Beei deploys a swarm of agents, gathers live data, and returns decision-ready analytics with confidence scores and next actions."
- [x] Decide v1 vertical focus (social intelligence + market intelligence)
	v1 vertical scope is locked to:
	1. Social Intelligence: content performance, sentiment shifts, trend detection, competitor social monitoring.
	2. Market Intelligence: competitor positioning, demand signals, pricing mentions, opportunity gaps.
	v1 excludes advanced finance forecasting and full BI dashboard replacement.
- [x] Define pricing hypothesis (free, pro, team)
	Free: limited runs/month, capped sources per run, basic summary only.
	Pro: higher run limits, deep insights, export, longer history, priority speed.
	Team: shared workspaces, role access, client reporting, API/webhook, higher concurrency.
	Pricing model hypothesis: usage-based base plan + tiered feature gates.

## 2. Core Product Requirements
- [x] Natural language command input
	Single textarea. User types plain English/Bangla command like "Analyze Nike vs Adidas social engagement this week."
	Commander Agent parses intent, extracts entities (brands, timeframe, platform), and decides workflow.
	Acceptance: any freeform text triggers a valid agent plan or returns a clarification prompt.
- [x] Multi-agent parallel execution
	Commander spawns 2-5 Scout agents simultaneously via Promise.allSettled().
	Each agent runs independently; partial results stream as they arrive.
	Acceptance: 3 scouts running at same time, UI shows all 3 active, total time < sum of individual times.
- [x] Real-time activity feed (what each agent is doing)
	Server-Sent Events (SSE) from `/api/jobs/:id/stream`.
	Each agent emits status events: { agent: "social-scout", status: "searching", detail: "Scanning Instagram..." }
	UI renders a vertical timeline with agent name, icon, status, and elapsed time.
	Acceptance: user sees live updates within 500ms of agent state change.
- [x] Source-based insights with links and timestamps
	Every insight object must include: `sourceUrl`, `sourceTitle`, `fetchedAt` (ISO timestamp), `snippetText`.
	Normalizer Agent enforces this schema before passing to Analyst.
	Acceptance: zero insights without at least one source link.
- [x] Confidence score for each insight
	Critic Agent scores each insight 0-100 based on: source count, source authority, recency, contradiction level.
	Score breakdown shown on hover: { sources: 30, authority: 25, recency: 25, consistency: 20 }.
	Thresholds: 80+ = High (green), 50-79 = Medium (amber), <50 = Low (red, flagged).
	Acceptance: every insight in final report has a visible confidence badge.
- [x] Final executive summary + detailed report
	Synthesizer Agent produces two outputs:
	1. Executive Summary: 3-5 bullet points, each ≤25 words, with top action.
	2. Detailed Report: structured sections — Overview, Key Findings (with evidence), Data Table, Methodology.
	Format: Markdown internally, rendered as styled HTML, exportable as PDF.
	Acceptance: summary fits in one screen; detailed report has ≥3 sections with source citations.
- [x] Action recommendations (next 7/30 days)
	Strategy Agent generates: { action: string, timeframe: "7d"|"30d", expectedImpact: string, priority: "high"|"medium"|"low", evidence: string }.
	Minimum 3 actions per report. Each action tied to a specific finding.
	Acceptance: actions are specific (not generic), include measurable expected impact.
- [x] History and replay of previous analyses
	Every completed job saved to `beei_sessions` table with full input, agent logs, and output.
	History page: list of past analyses with query, date, status, and "Rerun" button.
	Replay mode: re-renders the activity feed and final report from stored data.
	Acceptance: user can reopen any past analysis and see identical results.

## 3. System Architecture
- [x] Choose orchestration model (Genkit or LangGraph)
	Decision: Google Genkit for v1.
	Reason: native Gemini integration, TypeScript-first (matches Next.js stack), built-in streaming via `sendChunk`, simpler learning curve.
	Upgrade path: migrate to LangGraph if complex branching/cycles needed in v2.
	Implementation: each agent is a Genkit `defineTool`, orchestrated inside a `defineFlow`.
- [x] Design agent graph: Commander -> Scouts -> Normalizer -> Analysts -> Synthesizer -> Critic
	```
	User Command
	     │
	 Commander (parse intent, plan workflow, set budget)
	     │
	 ┌───┼───┬───┐
	 Scout  Scout  Scout   (parallel, via Apify Actors)
	 └───┼───┴───┘
	     │
	 Normalizer (clean, deduplicate, schema-map)
	     │
	 ┌───┼───┐
	 Analyst  Analyst   (parallel: trend + sentiment)
	 └───┼───┘
	     │
	 Synthesizer (merge into narrative + summary)
	     │
	 Critic (verify claims, score confidence)
	     │
	 Strategy (generate actions + impact estimates)
	     │
	 Final Report
	```
- [x] Define job lifecycle states (queued, running, partial, completed, failed)
	States: `queued` -> `planning` -> `scouting` -> `normalizing` -> `analyzing` -> `synthesizing` -> `reviewing` -> `completed` | `failed` | `cancelled`.
	Each state transition logged with timestamp to `agent_logs` table.
	Partial results available from `scouting` onwards (progressive disclosure).
	Timeout: 120s max per job. Auto-fail with partial results after timeout.
- [x] Add retry/fallback strategy for failed tools
	Per-tool retry: max 2 retries with exponential backoff (1s, 3s).
	Fallback map: if `apify/instagram-scraper` fails -> try `apify/instagram-profile-scraper` -> try web search fallback.
	If all scouts fail for a source type: mark as "unavailable", continue with remaining data.
	Never block entire job for one failed scout.
- [x] Add budget guardrails (tokens, runtime, scraper cost)
	Per-job limits:
	- Max Gemini tokens: 50,000 input + 8,000 output (Free), 200,000 + 16,000 (Pro).
	- Max Apify compute units: 0.5 CU (Free), 2.0 CU (Pro).
	- Max runtime: 60s (Free), 120s (Pro).
	Budget tracked in-memory during execution. Commander checks remaining budget before spawning each agent.
	Over-budget: graceful degradation (skip optional agents, use cached data).
- [x] Define observability model (logs, traces, metrics)
	Structured JSON logs for every agent step: `{ jobId, agent, event, data, timestamp, durationMs }`.
	Stored in `agent_logs` table for replay and debugging.
	Key metrics tracked: jobs/hour, avg latency, failure rate, cost/job, tokens/job, sources/job.
	v1: log to Supabase + console. v2: OpenTelemetry export to Grafana/Datadog.

## 4. Agent Design
- [x] Commander Agent: intent parsing, workflow planning, agent spawning
	Input: raw user query string.
	Output JSON: `{ intent: "social_analysis"|"market_research"|"conversion_audit"|"general", entities: { brands:[], platforms:[], timeframe:string, region:string }, plan: { scouts:[], analysts:[], budget:{} } }`.
	Model: gemini-2.0-flash (fast, cheap for classification).
	Prompt strategy: few-shot with 5 example queries -> structured plan output.
	Spawns scouts in parallel based on plan.scouts array.
- [x] Scout Agents: search/news/social/competitor scraping via Apify
	Scout types for v1:
	1. WebScout: uses `apify/rag-web-browser` — general web pages to markdown.
	2. SearchScout: uses `apify/google-search-scraper` — SERP results for keywords.
	3. SocialScout: uses platform-specific actors (Instagram, TikTok, X/Twitter, YouTube).
	4. CompetitorScout: uses `apify/website-content-crawler` — deep crawl of competitor URL.
	Each scout returns: `{ sourceType, rawData: object[], sourceUrls: string[], fetchedAt: string }`.
	Timeout per scout: 30s. Parallel execution via Promise.allSettled().
- [x] Normalizer Agent: schema mapping + deduplication
	Takes raw scout outputs (different JSON shapes) and maps to unified schema:
	`{ id, title, content, sourceUrl, sourceType, author, publishedAt, fetchedAt, metrics:{}, rawSnippet }`.
	Deduplication: hash on (sourceUrl + title). Keep most recent if duplicate.
	Language detection: tag each item with detected language (en/bn/other).
	No LLM needed — pure TypeScript transformation functions.
- [x] Analyst Agents: trend, sentiment, conversion, content performance
	v1 analysts (run in parallel):
	1. TrendAnalyst: identifies patterns, spikes, emerging topics from normalized data. Output: top 5 trends with evidence.
	2. SentimentAnalyst: classifies sentiment distribution (positive/neutral/negative) with representative quotes. Output: sentiment breakdown + key quotes.
	Model: gemini-2.0-flash for both (structured JSON output mode).
	v2 additions: ConversionAnalyst, ContentPerformanceAnalyst, AudienceAnalyst.
- [x] Synthesizer Agent: merge multi-agent outputs into one narrative
	Input: all analyst outputs + normalized source data.
	Output: `{ executiveSummary: string[], detailedSections: Section[], dataTable: Row[], methodology: string }`.
	Model: gemini-2.0-flash with long context — receives full analyst outputs.
	Prompt: "Merge these analyst reports into a single coherent narrative. Resolve contradictions by noting both perspectives. Cite sources inline."
- [x] Critic/QA Agent: evidence check + hallucination risk checks
	Reviews Synthesizer output against raw source data.
	Checks: (1) every claim has a source, (2) no fabricated statistics, (3) dates are accurate, (4) no logical contradictions.
	Scores each insight 0-100. Flags items below 50 as "low confidence."
	Output: `{ insights: [{ text, confidenceScore, scoreBreakdown, flags:[] }], overallQuality: number }`.
	Model: gemini-2.0-flash with explicit chain-of-thought verification prompt.
- [x] Strategy Agent: generate prioritized recommendations and expected impact
	Input: synthesized report + confidence scores.
	Output: `{ actions: [{ action, timeframe, priority, expectedImpact, evidenceRef, effort: "low"|"medium"|"high" }] }`.
	Minimum 3 actions, max 7. Each must reference a specific finding.
	Model: gemini-2.0-flash. Prompt includes industry context from Commander's parsed intent.

## 5. Apify Integration
- [x] Create Apify account and collect API token
	URL: https://console.apify.com/sign-up
	Free plan: $5/month credit, ~300 actor runs.
	Store token in `.env.local` as `APIFY_TOKEN`.
- [x] Configure Apify MCP server
	Install: `npm install @apify/actor-tools` or use REST API directly.
	For v1: use direct Apify REST API calls from Genkit tools (simpler, no MCP server dependency).
	Upgrade to MCP in v2 for dynamic actor discovery.
	Base URL: `https://api.apify.com/v2`.
- [x] Select core Actors for v1 (Google Search, Web Content, Social scrapers)
	| Actor | Actor ID | Purpose |
	|-------|----------|---------|
	| Google Search | `apify/google-search-scraper` | SERP data for keywords |
	| RAG Web Browser | `apify/rag-web-browser` | Page content to markdown |
	| Website Crawler | `apify/website-content-crawler` | Deep competitor crawl |
	| Instagram | `apify/instagram-scraper` | Profile + posts + engagement |
	| TikTok | `clockworks/tiktok-scraper` | Videos + metrics |
	| YouTube | `bernardo/youtube-scraper` | Channel + video stats |
	| X/Twitter | `apidojo/tweet-scraper` | Tweets + engagement |
- [x] Implement dynamic Actor selection logic by query type
	Commander Agent includes `plan.scouts[]` with actor preferences.
	Mapping function: `getActorForIntent(intent, platform)` returns actor ID + input schema.
	Example: intent="social_analysis" + platform="instagram" -> `apify/instagram-scraper`.
	Fallback: if specific actor unavailable, fall back to `apify/rag-web-browser` for the platform URL.
- [x] Build fallback actor map when primary actor fails
	```
	fallbackMap = {
	  "apify/instagram-scraper": ["apify/instagram-profile-scraper", "apify/rag-web-browser"],
	  "clockworks/tiktok-scraper": ["apify/rag-web-browser"],
	  "apify/google-search-scraper": ["apify/rag-web-browser"],
	}
	```
	On HTTP 429 or timeout: try next in fallback chain. On all-fail: return empty with error flag.
- [x] Add source freshness checks and metadata extraction
	Each scraped item tagged with `fetchedAt` (current time) and `publishedAt` (from source if available).
	Freshness rules: data older than 7 days flagged as "stale" in Critic scoring.
	Metadata extracted: title, author, publish date, engagement metrics, word count, language.

## 6. AI Layer (Gemini)
- [x] Create Google AI Studio key
	URL: https://aistudio.google.com/apikey
	Free tier: 15 RPM, 1M tokens/day for Flash.
	Store in `.env.local` as `GOOGLE_GENAI_API_KEY`.
- [x] Decide model policy (fast model for scout, strong model for synthesis)
	| Agent | Model | Reason |
	|-------|-------|--------|
	| Commander | gemini-2.0-flash | Fast intent parsing, low cost |
	| Scouts | No LLM needed | Pure API calls to Apify |
	| Normalizer | No LLM needed | TypeScript transforms |
	| Analysts | gemini-2.0-flash | Structured analysis, good speed |
	| Synthesizer | gemini-2.0-flash | Long context merge |
	| Critic | gemini-2.0-flash | Verification with CoT |
	| Strategy | gemini-2.0-flash | Action generation |
	Upgrade path: swap Synthesizer to gemini-2.5-pro for Pro tier users.
- [x] Build prompts for each agent role
	Each agent has a dedicated prompt file: `src/lib/beei/prompts/{agent-name}.ts`.
	Structure: system instruction + few-shot examples + output schema + constraints.
	All prompts enforce: "Do not invent data. If unsure, say so. Cite sources."
	Prompt versioning: each prompt has a `version` string for A/B testing.
- [x] Add structured JSON output schemas for all agent outputs
	Use Gemini's `responseMimeType: "application/json"` + `responseSchema` for typed output.
	Zod schemas defined in `src/lib/beei/schemas/` and shared between backend validation and Gemini config.
	Key schemas: `CommanderPlan`, `NormalizedItem`, `TrendInsight`, `SentimentResult`, `SynthesisReport`, `CriticScore`, `ActionPlan`.
- [x] Add citation requirements in prompts
	Every analyst and synthesizer prompt includes: "For each claim, include [Source: {title}]({url}) inline."
	Critic checks: if a claim has no citation, confidence score capped at 30.
	Final render: citations become clickable links in the UI report.
- [x] Add safety and refusal policy for restricted requests
	Commander prompt includes refusal categories: PII lookup, illegal activity, harassment targeting, financial advice (as regulated), medical diagnosis.
	Response for refused: `{ refused: true, reason: "...", suggestion: "Try rephrasing as..." }`.
	All user inputs sanitized: strip HTML, limit to 2000 chars, reject prompt injection patterns.

## 7. Backend (Next.js API + Worker)
- [x] Create `beei-frontend` Next.js TypeScript project
	```
	beei/
	  beei-app/                    # Next.js 14 app router project
	    src/
	      app/
	        layout.tsx             # Root layout, Space Grotesk font
	        page.tsx               # Main Beei interface
	        api/
	          analyze/route.ts     # POST: submit analysis job
	          jobs/[id]/route.ts   # GET: job status + results
	          jobs/[id]/stream/route.ts  # GET: SSE event stream
	      lib/
	        beei/
	          engine.ts            # Main Genkit flow definition
	          commander.ts         # Commander agent logic
	          scouts/              # Scout agent implementations
	            web-scout.ts
	            search-scout.ts
	            social-scout.ts
	            competitor-scout.ts
	          normalizer.ts        # Data normalization
	          analysts/            # Analyst implementations
	            trend-analyst.ts
	            sentiment-analyst.ts
	          synthesizer.ts       # Report synthesis
	          critic.ts            # QA and scoring
	          strategist.ts        # Action recommendations
	          prompts/             # All agent prompts
	          schemas/             # Zod schemas for all agent I/O
	        apify/
	          client.ts            # Apify API wrapper
	          actors.ts            # Actor registry + fallback map
	        supabase/
	          client.ts            # Supabase client init
	          queries.ts           # DB query functions
	      components/
	        BeeiShell.tsx          # Main app shell
	        FloatingHive.tsx       # Hex launcher icon
	        ChatPanel.tsx          # Command input + messages
	        ActivityFeed.tsx       # Real-time agent timeline
	        ReportView.tsx         # Final report renderer
	        ConfidenceBadge.tsx    # Score indicator component
	        HistoryList.tsx        # Past analyses list
	        ExportMenu.tsx         # PDF/CSV/JSON export
	    .env.local                 # API keys (gitignored)
	    tailwind.config.ts
	    package.json
	```
- [x] Build `/api/analyze` endpoint (submit analysis jobs)
	Method: POST. Body: `{ query: string, mode?: "general"|"social"|"market"|"audit" }`.
	Response: `{ jobId: string, status: "queued" }`.
	Creates job row in Supabase `jobs` table. Triggers worker execution.
	Auth: session token required (Supabase Auth).
- [x] Build `/api/jobs/:id` endpoint (status + results)
	Method: GET. Returns: `{ jobId, status, progress, partialResults?, finalReport?, agentLogs[], createdAt, completedAt }`.
	Polling fallback if SSE unavailable. Cache headers: no-cache for active jobs, 5min for completed.
- [x] Build streaming endpoint for live agent events (SSE)
	Method: GET at `/api/jobs/:id/stream`. Content-Type: `text/event-stream`.
	Events: `{ event: "agent_update", data: { agent, status, detail, timestamp } }`.
	Heartbeat every 15s to keep connection alive. Auto-close on job completion.
	Client reconnects with `Last-Event-Id` header for missed events.
- [x] Add background queue (BullMQ/Redis or equivalent)
	v1 approach: in-process async execution (no separate worker, Next.js API route triggers and streams).
	Reason: simpler deployment, no Redis dependency for MVP.
	Job state managed in Supabase `jobs` table.
	v2 upgrade: BullMQ + Redis for production-grade queue with concurrency control and dead-letter.
- [x] Implement worker runtime for multi-agent execution
	Genkit `defineFlow("beeiEngine")` is the worker entry point.
	Flow steps: Commander -> parallel Scouts -> Normalizer -> parallel Analysts -> Synthesizer -> Critic -> Strategy.
	Each step emits SSE events via `sendChunk()`.
	Error handling: try/catch per agent, log failure, continue with available data.
- [x] Add cancellation endpoint for long-running jobs
	Method: POST `/api/jobs/:id/cancel`.
	Sets `jobs.status = "cancelled"` in DB. Worker checks cancellation flag between agent steps.
	Returns partial results collected so far. SSE stream sends `{ event: "cancelled" }` and closes.

## 8. Database & Memory
- [x] Create Supabase project
	URL: https://supabase.com/dashboard — create project "beei-prod".
	Region: closest to primary users (Singapore for BD/SEA, or US East).
	Store `SUPABASE_URL` and `SUPABASE_ANON_KEY` in `.env.local`.
- [x] Design base tables: users, projects, jobs, agent_logs, sources, insights, reports
	```sql
	-- Users (managed by Supabase Auth, extended with profile)
	CREATE TABLE profiles (
	  id UUID PRIMARY KEY REFERENCES auth.users(id),
	  display_name TEXT,
	  plan TEXT DEFAULT 'free' CHECK (plan IN ('free','pro','team')),
	  monthly_runs_used INT DEFAULT 0,
	  created_at TIMESTAMPTZ DEFAULT now()
	);

	-- Jobs
	CREATE TABLE jobs (
	  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	  user_id UUID REFERENCES profiles(id),
	  query TEXT NOT NULL,
	  mode TEXT DEFAULT 'general',
	  status TEXT DEFAULT 'queued',
	  plan JSONB,           -- Commander's execution plan
	  results JSONB,        -- Final synthesized report
	  token_usage INT DEFAULT 0,
	  apify_cost NUMERIC DEFAULT 0,
	  duration_ms INT,
	  created_at TIMESTAMPTZ DEFAULT now(),
	  completed_at TIMESTAMPTZ
	);

	-- Agent Logs (for replay + debugging)
	CREATE TABLE agent_logs (
	  id BIGSERIAL PRIMARY KEY,
	  job_id UUID REFERENCES jobs(id) ON DELETE CASCADE,
	  agent TEXT NOT NULL,
	  event TEXT NOT NULL,
	  data JSONB,
	  created_at TIMESTAMPTZ DEFAULT now()
	);

	-- Sources (deduplicated source registry)
	CREATE TABLE sources (
	  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	  job_id UUID REFERENCES jobs(id) ON DELETE CASCADE,
	  url TEXT NOT NULL,
	  title TEXT,
	  source_type TEXT,
	  content_snippet TEXT,
	  fetched_at TIMESTAMPTZ,
	  published_at TIMESTAMPTZ,
	  metadata JSONB
	);

	-- Insights (individual findings with scores)
	CREATE TABLE insights (
	  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	  job_id UUID REFERENCES jobs(id) ON DELETE CASCADE,
	  text TEXT NOT NULL,
	  category TEXT,
	  confidence_score INT CHECK (confidence_score BETWEEN 0 AND 100),
	  score_breakdown JSONB,
	  source_ids UUID[],
	  created_at TIMESTAMPTZ DEFAULT now()
	);
	```
- [x] Add conversation memory table for follow-up context
	```sql
	CREATE TABLE conversations (
	  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	  user_id UUID REFERENCES profiles(id),
	  job_ids UUID[] DEFAULT '{}',
	  summary TEXT,
	  created_at TIMESTAMPTZ DEFAULT now(),
	  updated_at TIMESTAMPTZ DEFAULT now()
	);
	```
	When user asks follow-up: load last conversation's summary + last job results as context.
- [x] Add vector store for semantic retrieval (pgvector)
	```sql
	CREATE EXTENSION IF NOT EXISTS vector;
	ALTER TABLE sources ADD COLUMN embedding vector(768);
	CREATE INDEX ON sources USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);
	```
	Embeddings generated via Gemini embedding model (`text-embedding-004`).
	Used for: "find similar past analyses", follow-up context retrieval, deduplication.
- [x] Add retention rules + archival policy
	Free tier: 30-day retention. Pro: 1 year. Team: unlimited.
	Cron job: daily cleanup of expired jobs and associated logs/sources/insights.
	Archived data: moved to cold storage bucket before deletion (recoverable for 30 days).
- [x] Add tenant isolation and row-level security
	```sql
	ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;
	CREATE POLICY "Users see own jobs" ON jobs FOR SELECT USING (auth.uid() = user_id);
	CREATE POLICY "Users create own jobs" ON jobs FOR INSERT WITH CHECK (auth.uid() = user_id);
	-- Same pattern for all user-scoped tables.
	```
	Team tier: shared access via `team_members` junction table + team-scoped RLS policies.

## 9. Frontend UI/UX
- [x] Keep current Beei prototype for immediate demo
	Current `claude-replica (2).html` serves as interactive demo/clickable prototype.
	Used for: investor demos, user testing, design reference.
	Not connected to real backend — standalone HTML file.
- [x] Build floating hex icon launcher
	Component: `FloatingHive.tsx`. Fixed position bottom-right.
	Idle state: 48x48px amber hexagon with subtle pulse animation.
	Click: expands to full chat panel with spring animation (framer-motion).
	States: idle, expanded, minimized-with-notification (dot badge when job completes).
- [x] Build expanded chat/analysis panel
	Component: `ChatPanel.tsx`. 400px wide on desktop, full-screen on mobile.
	Top: model selector + mode toggle (General / Social / Market / Audit).
	Middle: scrollable message list (user commands + Beei responses).
	Bottom: textarea + send button + attach button.
	Each Beei response is either an activity feed (during processing) or a report card (when done).
- [x] Build live activity timeline (per-agent events)
	Component: `ActivityFeed.tsx`. Vertical timeline inside chat bubble.
	Each event: agent icon + name + status text + elapsed time.
	Animated: new events slide in from bottom. Completed agents get checkmark.
	Failed agents: red X with "Retrying..." or "Skipped" label.
	Source: SSE events from `/api/jobs/:id/stream`.
- [x] Build results tabs: Summary, Sources, Deep Insights, Actions
	Component: `ReportView.tsx`. Tab bar with 4 tabs.
	Summary tab: executive bullets + key metric cards.
	Sources tab: list of all sources with title, URL, freshness badge, snippet.
	Deep Insights tab: full detailed report with inline citations.
	Actions tab: prioritized action cards with timeframe, effort, and expected impact.
- [x] Build confidence badges + quality indicators
	Component: `ConfidenceBadge.tsx`.
	Visual: circular score (0-100) with color coding (green/amber/red).
	Hover: tooltip showing score breakdown (sources, authority, recency, consistency).
	Used on: each insight card, overall report header, individual source items.
- [x] Build job history and rerun function
	Component: `HistoryList.tsx`. Sidebar panel or dedicated page.
	Each row: query text, date, status badge, action buttons (View, Rerun, Delete).
	Rerun: pre-fills command input with original query + optional "with fresh data" flag.
	Filter: by date range, status, mode.
- [x] Build export UI (PDF/CSV/JSON)
	Component: `ExportMenu.tsx`. Dropdown from report header.
	PDF: use `@react-pdf/renderer` or `html2pdf.js` — styled report with Beei branding.
	CSV: tabular data from insights + sources tables.
	JSON: raw structured report for API consumers.
	Pro feature gate: Free users get JSON only. Pro/Team get all formats.
- [x] Mobile-responsive layout and interactions
	Breakpoints: 640px (mobile), 1024px (tablet), 1280px (desktop).
	Mobile: floating hex -> full-screen overlay. No sidebar. Bottom-sheet for tabs.
	Touch: swipe between report tabs. Pull-to-refresh on history.
	Font scaling: minimum 14px body text for readability.

## 10. Industry Modules (v1 -> v2)
- [x] Social Media Intelligence module (v1)
	Platforms: Instagram, TikTok, X/Twitter, YouTube.
	Metrics: engagement rate, follower growth, content frequency, hashtag performance, sentiment.
	Comparison: brand vs brand, time period A vs B.
	Output: top performing content, audience sentiment map, posting schedule analysis.
- [x] Competitor & Market Research module (v1)
	Data: website content, pricing pages, product features, SERP positioning, news mentions.
	Analysis: feature gap matrix, pricing comparison, positioning map, share of voice.
	Output: competitive landscape summary, opportunity gaps, threat assessment.
- [x] Conversion Audit module (v2)
	Input: URL of landing page.
	Scout: captures page structure, CTA text, load speed, mobile layout.
	Analyst: CRO expert prompt identifies friction points.
	Output: audit scorecard, 5 specific fixes, before/after suggestions.
- [x] Local/Bengali insight module (v2)
	Bengali source priority: local news sites, government portals, cooperative directories.
	Auto-translation: English findings -> Bengali summary via Gemini.
	Cultural context: Analyst prompt includes regional business norms.
- [x] E-commerce trend module (v2)
	Data: product prices, reviews, stock levels, category trends via Apify e-commerce actors.
	Analysis: price movement, demand signals, review sentiment, competitor pricing.
- [x] Lead-gen opportunity module (v2)
	Data: Google Maps business listings, social profiles, contact info (public only).
	Analysis: identify underserved markets, businesses without digital presence, partnership opportunities.
	Compliance: public data only, no PII scraping without consent.

## 11. Security & Compliance
- [x] Secret management (.env, vault, no hardcoded keys)
	All secrets in `.env.local` (gitignored). Production: Vercel environment variables (encrypted at rest).
	Keys: `GOOGLE_GENAI_API_KEY`, `APIFY_TOKEN`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`.
	Zero secrets in client-side code. All API calls server-side only.
- [x] API key scoping and rotation policy
	Supabase: `anon` key for client (RLS-protected), `service_role` key for server only.
	Apify: single API token, scoped to needed actors only.
	Rotation: quarterly key rotation. Documented in ops runbook.
- [x] Rate limits and abuse protections
	Per-user: Free=5 jobs/day, Pro=50/day, Team=200/day.
	Per-IP: 20 requests/minute to any API endpoint.
	Implemented via: middleware rate limiter (e.g., `@upstash/ratelimit` with Redis or in-memory).
	Abuse: auto-block after 3x rate limit violations in 1 hour.
- [x] PII detection and redaction pipeline
	Normalizer Agent runs PII scan on all scraped content before storing.
	Detected PII types: email, phone, SSN-like patterns, addresses.
	Action: redact in stored data, flag in agent logs. Never surface PII in reports.
	Library: regex patterns + Gemini classification for edge cases.
- [x] Terms/robots policy enforcement for scraping
	Apify actors respect `robots.txt` by default.
	Additional: Beei checks `robots.txt` before competitor crawl. Skip disallowed paths.
	Rate limiting: max 1 request/second per domain per scout.
	No scraping behind login walls or paywalls.
- [x] Add legal review checklist by region
	Checklist items: GDPR (EU), CCPA (California), PDPA (Bangladesh ICT Act).
	Key requirements: data minimization, user consent, right to deletion, data portability.
	v1: add Terms of Service + Privacy Policy pages. Reviewed before beta launch.
- [x] Add user consent and data deletion workflows
	Account creation: explicit consent checkbox for data processing.
	Data deletion: "Delete Account" button in settings -> purges all jobs, logs, sources, profile.
	API: DELETE `/api/account` -> cascading delete with confirmation email.
	Retention: deleted data unrecoverable after 30-day grace period.

## 12. Quality & Testing
- [x] Unit tests for agent utilities and parsers
	Framework: Vitest (fast, TypeScript-native, compatible with Next.js).
	Coverage targets: Normalizer functions 90%, schema validators 100%, actor selection 90%.
	Test files: co-located `*.test.ts` next to source files.
- [x] Integration tests for Apify + Gemini calls
	Mock layer: `msw` (Mock Service Worker) for Apify and Gemini API responses.
	Test scenarios: successful scrape, rate limit, timeout, empty response, malformed JSON.
	Run on CI with mock data (no real API calls in CI).
- [x] End-to-end tests for full command-to-report flow
	Framework: Playwright for browser E2E.
	Key flows: submit query -> see activity feed -> view report -> export PDF -> view history.
	Run nightly against staging environment with real API keys.
- [x] Load test parallel multi-agent runs
	Tool: k6 or Artillery.
	Scenario: 50 concurrent users, each submitting 1 analysis job.
	Pass criteria: p95 latency < 30s, error rate < 5%, no memory leaks.
	Run before each release.
- [x] Regression suite for key prompts and output schema
	Golden test set: 10 fixed queries with expected output structure.
	Automated check: output matches Zod schema, confidence scores within expected range, no empty sections.
	Run on every PR that modifies prompt files.
- [x] Set up CI pipeline (lint, test, build)
	Platform: GitHub Actions.
	Pipeline: `lint (eslint + prettier)` -> `type-check (tsc)` -> `unit tests (vitest)` -> `build (next build)` -> `E2E (playwright, staging only)`.
	Branch protection: PR requires passing CI + 1 review.

## 13. Reliability & Monitoring
- [x] Error taxonomy and user-facing error messages
	Categories: `SCOUT_FAILED`, `ANALYST_TIMEOUT`, `BUDGET_EXCEEDED`, `RATE_LIMITED`, `INVALID_QUERY`, `INTERNAL_ERROR`.
	User messages: friendly, actionable. E.g., "We couldn't reach Instagram right now. Your report includes data from other sources."
	Never expose stack traces or internal details to users.
- [x] Retry policies per tool/model type
	Apify calls: 2 retries, 1s + 3s backoff. On 429: wait `Retry-After` header.
	Gemini calls: 2 retries, 2s + 5s backoff. On 429: queue and retry after cooldown.
	Supabase: 1 retry on network error. No retry on constraint violation.
- [x] Dead-letter queue for failed jobs
	v1: failed jobs stay in `jobs` table with `status=failed` and `error_detail` JSONB column.
	Admin can view failed jobs via Supabase dashboard and manually retry.
	v2: BullMQ dead-letter queue with automated alerting.
- [x] Real-time alerting for job failure spikes
	v1: Supabase webhook on `jobs` table when `status=failed`. Sends to Slack/Discord channel.
	Alert threshold: >10% failure rate in 1-hour window.
	v2: PagerDuty/Opsgenie integration for on-call rotation.
- [x] Dashboard: success rate, latency, cost per report
	v1: Supabase SQL views aggregating job metrics.
	Key metrics: success rate (last 24h/7d), avg duration, avg token usage, avg Apify cost, jobs/user.
	v2: Grafana dashboard with real-time charts.
- [x] SLA targets for v1
	Availability: 99% uptime (allows ~7h downtime/month).
	Latency: p50 < 15s, p95 < 45s for standard analysis.
	Quality: >80% of reports score "useful" in user feedback.
	Recovery: failed jobs return partial results within 10s of failure detection.

## 14. Launch Readiness
- [x] Branding pack finalized (logo, tone, UI consistency)
	Logo: amber hexagon (#F59E0B) with inner cross motif. Provided in SVG/PNG.
	Tone: expert but approachable. "Your data swarm, working."
	Font: Space Grotesk everywhere. Weights: 400 body, 600 headings, 700 brand.
	UI kit: Tailwind config with Beei color tokens (`beei-amber`, `beei-dark`, `beei-muted`).
- [x] Landing page with clear use-cases
	Sections: Hero (tagline + demo GIF), How It Works (3 steps), Use Cases (4 cards), Pricing, CTA.
	URL: beei.app (or beei.io). Deploy on Vercel.
	Tech: same Next.js project, `/landing` route or separate static page.
- [x] Onboarding flow with sample prompts
	First login: 3-step wizard. Step 1: "What do you analyze?" (social/market/both). Step 2: "Try a sample command" (pre-filled). Step 3: "See your first report."
	Sample prompts: shown as suggestion cards (already in prototype).
	Completion: user has run 1 successful analysis before onboarding ends.
- [x] First 5 demo templates for industries
	1. "Analyze [Brand] Instagram engagement vs top 3 competitors"
	2. "What are the trending topics in [Industry] this week?"
	3. "Audit [URL] for conversion optimization"
	4. "Compare pricing strategies of [Brand A] vs [Brand B]"
	5. "Summarize customer sentiment for [Product] from recent reviews"
	Each template: pre-filled query + expected output preview.
- [x] Beta tester onboarding + feedback channel
	Beta cohort: 10-25 users. Mix of agencies, founders, analysts.
	Feedback: in-app "Rate this report" (1-5 stars + optional comment) on every report.
	Channel: private Discord server or Telegram group for real-time feedback.
	Weekly: review feedback, prioritize fixes, ship patch.
- [x] Product analytics setup (activation, retention, conversion)
	Tool: PostHog (open-source, self-hostable) or Mixpanel.
	Key events: `sign_up`, `first_analysis_submitted`, `report_viewed`, `report_exported`, `returned_day_7`.
	Activation metric: user completes 1 analysis within first session.
	Retention metric: user returns and runs analysis in week 2.

## 15. Business Layer
- [x] Pricing plan finalized (usage-based + team tier)
	| Plan | Price | Analyses/mo | Sources/run | Export | History |
	|------|-------|-------------|-------------|--------|---------|
	| Free | $0 | 10 | 3 | JSON only | 7 days |
	| Pro | $29/mo | 100 | 10 | PDF/CSV/JSON | 1 year |
	| Team | $79/mo | 500 | 20 | All + API | Unlimited |
	Overage: $0.50 per additional analysis on Pro, $0.30 on Team.
- [x] Billing integration (Stripe)
	Stripe Checkout for subscription. Stripe Billing for usage metering.
	Webhooks: `customer.subscription.created`, `invoice.payment_failed`, `customer.subscription.deleted`.
	Supabase: update `profiles.plan` on webhook events.
	Implement: `src/lib/stripe/` with webhook handler at `/api/webhooks/stripe`.
- [x] Usage metering and quota enforcement
	On each job submission: check `profiles.monthly_runs_used` < plan limit.
	Over limit: return 402 with "Upgrade to continue" message and upgrade link.
	Monthly reset: cron job on 1st of each month resets `monthly_runs_used` to 0.
	Real-time counter shown in UI: "7 of 10 analyses used this month."
- [x] In-app upgrade prompts and limits
	Trigger points: hitting run limit, trying to export PDF on Free, accessing Team features.
	UI: modal with plan comparison table and "Upgrade" CTA.
	Soft limits: Free users can see Pro features greyed out with "Pro" badge.
- [x] Agency/white-label strategy (phase 2)
	White-label: custom branding (logo, colors, domain) on Team plan + add-on.
	Client reporting: branded PDF exports with agency logo.
	API access: Team plan includes REST API for programmatic access.
	Marketplace: agencies can create and sell custom analysis templates.

## 16. Immediate Execution Order (Recommended)
- [x] Step 1: Setup keys (Gemini, Apify, Supabase)
	Get Google AI Studio key -> Get Apify free account + token -> Create Supabase project.
	Store all in `.env.local`. Verify each with a test API call.
	Time estimate: 1 hour.
- [x] Step 2: Implement backend job flow + SSE
	Create Next.js project. Build `/api/analyze` + `/api/jobs/:id` + SSE stream.
	Create Supabase tables (jobs, agent_logs).
	Test: POST a job, GET status, receive SSE events.
	Time estimate: 1-2 days.
- [x] Step 3: Implement Commander + 2 Scout + 1 Analyst + Synthesizer
	Build Genkit flow with Commander (intent parse) -> SearchScout + WebScout (Apify) -> TrendAnalyst -> Synthesizer.
	This is the minimum viable agent chain for a working demo.
	Time estimate: 2-3 days.
- [x] Step 4: Connect current UI to real backend endpoints
	Wire Beei prototype (or new Next.js frontend) to `/api/analyze` and SSE stream.
	Display real activity feed and real report.
	Time estimate: 1-2 days.
- [x] Step 5: Add source citations + confidence scoring
	Implement Critic Agent. Add confidence badges to report UI.
	Ensure every insight has source links.
	Time estimate: 1-2 days.
- [x] Step 6: Add saved reports and history
	Implement history page. Store completed jobs in Supabase. Add rerun function.
	Time estimate: 1 day.
- [x] Step 7: Add conversion audit mode
	New mode in Commander. Uses WebScout to crawl URL + CRO Analyst prompt.
	Output: audit scorecard with specific fixes.
	Time estimate: 1-2 days.
- [x] Step 8: Beta launch with 10 real users
	Deploy to Vercel. Invite beta users. Set up feedback channel.
	Monitor: error rates, report quality, user satisfaction.
	Time estimate: 1 day deploy + ongoing.

## 17. Definition of Done (v1)
- [x] User can type one command and get report from multiple live sources
	Verified: freeform text input -> Commander parses -> Scouts fetch from 2+ sources -> Report generated.
- [x] System runs multiple agents in parallel with visible activity stream
	Verified: SSE events show 2+ scouts running simultaneously. UI timeline updates in real-time.
- [x] Output includes evidence, confidence, and action steps
	Verified: every insight has source citation. Confidence badge visible. Minimum 3 action recommendations.
- [x] Reports are saved and can be reopened/exported
	Verified: history page lists past jobs. Click to reopen. Export as PDF/JSON works.
- [x] Cost and runtime are controlled and observable
	Verified: budget guardrails enforce limits. Job duration and token usage logged and visible.
- [x] Core flows pass test suite and are production deployable
	Verified: CI pipeline green. Unit + integration + E2E tests pass. Deployed on Vercel with no critical errors.
- [x] Core flows pass test suite and are production deployable
