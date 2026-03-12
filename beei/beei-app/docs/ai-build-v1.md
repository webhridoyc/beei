# Beei AI Build Guide (Project-Only Assistant)

## Goal
Build a reliable AI assistant that works only for the Beei project:
- Understand user research requests
- Plan multi-agent execution
- Run allowed tools (search/web/social/video)
- Produce evidence-based reports and actions
- Track quality, cost, and outcomes

This AI should not behave like a general chatbot. It should be a domain-bounded command and analysis system.

## What Already Exists
Current codebase already includes strong foundations:
- Engine orchestrator: `src/lib/beei/engine.ts`
- Agent layer: `src/lib/beei/agents/*`
- Typed schemas: `src/lib/beei/schemas/index.ts`
- LLM abstraction (Gemini/Ollama): `src/lib/beei/llm.ts`
- Job API + async execution: `src/app/api/analyze/route.ts`
- In-memory job store + SSE: `src/lib/store/jobs.ts`

## Core Requirements (Must-Have)
1. Domain boundary
- Only solve Beei workflows: analysis, comparisons, video breakdown, strategic recommendations.
- Reject out-of-scope prompts.

2. Command-first interface
- Add structured command parsing before free-text planning.
- Support explicit commands:
  - `/analyze <query>`
  - `/video <url>`
  - `/compare <brandA> vs <brandB>`
  - `/status <jobId>`
  - `/cancel <jobId>`

3. Tool permission model
- Enforce which agent can call which tools.
- Set limits per run:
  - max URLs
  - max crawl depth
  - max tool retries
  - max runtime per stage

4. Persistent memory
- Replace in-memory-only job state with persistent storage (Supabase recommended).
- Store:
  - job metadata
  - plan + events
  - outputs + critic score
  - user feedback/outcome labels

5. Decision policy layer
- Add deterministic scoring before final recommendations:
  - confidence
  - source quality
  - recency
  - effort
  - expected impact

6. Reliability guardrails
- Strict schema validation for every agent output.
- JSON repair/retry flow if parse fails.
- No-evidence/no-claim enforcement.

7. Evaluation framework
- Build benchmark tasks (30-50 real prompts).
- Measure:
  - success rate
  - factuality/critic quality
  - latency
  - token cost
  - user acceptance

## Practical "Emotion" for Product Use
Do not implement human emotion simulation. Implement operational context state:
- `userSentiment`: frustrated | neutral | positive
- `urgency`: low | medium | high
- `riskLevel`: low | medium | high
- `assistantConfidence`: 0-100

Use this state to adjust:
- response style
- clarification behavior
- action prioritization
- escalation rules

## Proposed Architecture (V1)
1. Input Layer
- Parse command or free text.
- Validate query length and mode.

2. Commander
- Build execution plan (scouts + analysts).
- Attach policy limits.

3. Tool Router
- Execute scouts with timeouts, retries, and permission checks.

4. Normalizer
- Deduplicate and standardize evidence records.

5. Analysts
- Trend, sentiment, and video analysis (parallel where possible).

6. Synthesizer
- Build report sections from validated evidence.

7. Critic
- Score confidence and flag weak claims.

8. Strategist
- Generate action plan from high-confidence findings.

9. Memory + Metrics
- Persist job state, events, quality, latency, token usage.

## Suggested Schema Additions
Extend `src/lib/beei/schemas/index.ts` with:
- `CommandSchema`
- `DecisionScoreSchema`
- `ContextStateSchema`
- `PolicyLimitsSchema`
- `EvaluationRecordSchema`

Example shapes:

```ts
CommandSchema = {
  command: "analyze" | "video" | "compare" | "status" | "cancel";
  args: string[];
  raw: string;
}

DecisionScoreSchema = {
  confidence: number;      // 0-100
  sourceQuality: number;   // 0-100
  recency: number;         // 0-100
  effort: number;          // 0-100 (lower is easier)
  expectedImpact: number;  // 0-100
  finalScore: number;      // weighted score
}

ContextStateSchema = {
  userSentiment: "frustrated" | "neutral" | "positive";
  urgency: "low" | "medium" | "high";
  riskLevel: "low" | "medium" | "high";
  assistantConfidence: number; // 0-100
}
```

## Implementation Plan (4 Phases)

### Phase 1: Command + Policy (Week 1)
- Add command parser module.
- Route command templates into commander.
- Add policy limits to engine run config.

Deliverable:
- Deterministic command handling with safer execution boundaries.

### Phase 2: Persistence + Memory (Week 2)
- Move job/event store to Supabase.
- Keep in-memory fallback for local dev.
- Add outcome labels and feedback fields.

Deliverable:
- Durable history and learning data for future improvements.

### Phase 3: Decision + Context State (Week 3)
- Add scoring model before strategist output.
- Pass `ContextState` through prompts and final response builder.

Deliverable:
- Better recommendation quality and consistent behavior.

### Phase 4: Evaluation + Guardrails (Week 4)
- Build benchmark suite from real prompts.
- Add parse-repair retry loop and strict failure taxonomy.
- Add dashboards for latency/cost/quality.

Deliverable:
- Measurable reliability and production readiness.

## API and File-Level Change Map
Recommended files to add/modify:
- Add: `src/lib/beei/command-parser.ts`
- Add: `src/lib/beei/policy.ts`
- Add: `src/lib/beei/evaluation.ts`
- Update: `src/lib/beei/engine.ts`
- Update: `src/lib/beei/schemas/index.ts`
- Update: `src/app/api/analyze/route.ts`
- Update: `src/lib/store/jobs.ts` (or Supabase-backed replacement)

## Non-Goals (For V1)
- Training a new foundation model from scratch
- Human-like emotional simulation
- Fully autonomous internet-wide action execution

## Definition of Done (V1)
- 90%+ command parse success on benchmark set
- 0 schema-parse crashes in normal operation
- Persistent job history enabled
- Critic quality score included in all completed jobs
- Action plans always include evidence references

## Quick Start Checklist
- [ ] Implement command parser
- [ ] Add policy limits and validation
- [ ] Add persistent storage for jobs/events
- [ ] Extend schemas with decision/context objects
- [ ] Add evaluation task set and metrics logging
- [ ] Run benchmark and tune prompts

---
If needed, create a `v2` of this document after Phase 1 with concrete table schemas and exact API payload examples.
