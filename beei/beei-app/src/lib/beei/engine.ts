import {
  runScout,
  normalizeScoutResults,
  runTrendAnalyst,
  runSentimentAnalyst,
  runVideoAnalyst,
  runSynthesizer,
  runCritic,
  runStrategist,
} from "./agents";
import type { ScoutResult } from "./agents";
import type {
  AgentEvent,
  CommanderPlan,
  TrendAnalysis,
  SentimentResult,
  SynthesisReport,
  CriticReport,
  ActionPlan,
  NormalizedItem,
  ViralBlueprint,
} from "./schemas";
import { runSmartRouter } from "./smart-router";
import type { MemoryTurn } from "./memory";
import { buildConversationMemory } from "./memory";
import { runSelfHealingLoop } from "./self-healing";
import { estimateQueryDepth } from "./depth-control";
import type { QueryDepth } from "./depth-control";
import { preQueryGuard, postReportGuard } from "./guardrails";
import { runAnalystDebate } from "./debate";
import type { DebateResult } from "./debate";
import { getSkillContext, detectSkills } from "./skills";

export interface EngineResult {
  plan: CommanderPlan;
  normalizedItems: NormalizedItem[];
  trends?: TrendAnalysis;
  sentiment?: SentimentResult;
  viralBlueprint?: ViralBlueprint;
  synthesis: SynthesisReport;
  critic: CriticReport;
  actions: ActionPlan;
  totalTokens: number;
  durationMs: number;
  /** Smart Router metadata */
  routerConfidence?: number;
  routerReasoning?: string;
  /** Self-healing metadata */
  healingApplied?: boolean;
  healingNotes?: string;
  /** Adaptive depth metadata */
  queryDepth?: QueryDepth;
  depthReasoning?: string;
  /** Analyst debate metadata (deep queries only) */
  debateResult?: DebateResult;
  /** Detected skill specializations */
  skillsDetected?: string[];
}

type EventEmitter = (event: AgentEvent) => void;

function emit(
  emitter: EventEmitter | undefined,
  jobId: string,
  agent: string,
  status: string,
  detail: string
) {
  emitter?.({
    jobId,
    agent,
    status,
    detail,
    timestamp: new Date().toISOString(),
  });
}

/**
 * Main Beei Engine — now with:
 * 1. Agent Memory: conversation context passed to router + analysts
 * 2. LLM Smart Router: replaces regex Commander with LLM classification
 * 3. Self-Healing Loop: auto-retries weakest analyst if Critic scores < 50
 * 4. Adaptive Depth Control: scales pipeline based on query complexity
 */
export async function runBeeiEngine(
  jobId: string,
  query: string,
  onEvent?: EventEmitter,
  /** Conversation turns for context-aware follow-ups */
  conversationHistory?: MemoryTurn[]
): Promise<EngineResult> {
  const startTime = Date.now();
  let totalTokens = 0;

  // ── Safety: Pre-query guardrails ───────────────────
  const guard = preQueryGuard(query);
  if (!guard.allowed) {
    throw new Error(guard.reason || "Query blocked by safety guardrails.");
  }
  // Use sanitized query if PII was redacted
  const safeQuery = guard.sanitizedQuery || query;

  // ── Build conversation memory ──────────────────────
  const memory = buildConversationMemory(conversationHistory || []);
  const contextSuffix = memory.contextBlock
    ? `\n\nConversation context:\n${memory.contextBlock}`
    : "";

  // ── Step 0: Adaptive Depth Estimation ──────────────
  const depthEstimate = estimateQueryDepth(safeQuery);
  emit(onEvent, jobId, "depth-control", "done", `Query depth: ${depthEstimate.depth} — ${depthEstimate.reasoning}`);

  // ── Step 1: Smart Router (LLM-powered Commander) ───
  emit(onEvent, jobId, "commander", "running", "Analyzing your query with AI-powered routing...");
  const routerResult = await runSmartRouter(safeQuery, memory.contextBlock || undefined);
  const plan = routerResult.plan;
  totalTokens += routerResult.tokenCount;

  // Enforce scout limits from depth control
  if (plan.plan.scouts.length > depthEstimate.maxScouts) {
    plan.plan.scouts = plan.plan.scouts.slice(0, depthEstimate.maxScouts);
  }

  emit(
    onEvent,
    jobId,
    "commander",
    "done",
    `Plan ready (${routerResult.confidence}% confidence, ${depthEstimate.depth} depth): ${plan.plan.scouts.length} scouts, ${plan.plan.analysts.length} analysts — ${routerResult.reasoning}`
  );

  // ── Step 2: Scouts (parallel) ──────────────────────
  emit(onEvent, jobId, "scouts", "running", `Deploying ${plan.plan.scouts.length} scouts...`);

  const scoutPromises = plan.plan.scouts.map(async (s, i) => {
    const scoutName = `scout-${s.type}-${i + 1}`;
    emit(onEvent, jobId, scoutName, "running", `Searching: ${s.target}`);
    try {
      const result = await runScout(s.type, s.target);
      emit(onEvent, jobId, scoutName, "done", `Found ${result.rawData.length} items from ${result.sourceUsed}`);
      return result;
    } catch (err) {
      emit(onEvent, jobId, scoutName, "failed", `Scout failed: ${err instanceof Error ? err.message : "Unknown error"}`);
      return null;
    }
  });

  const scoutResults = (await Promise.allSettled(scoutPromises))
    .map((r) => (r.status === "fulfilled" ? r.value : null))
    .filter((r): r is ScoutResult => r !== null);

  emit(
    onEvent,
    jobId,
    "scouts",
    "done",
    `${scoutResults.length}/${plan.plan.scouts.length} scouts returned data`
  );

  // ── Step 3: Normalize ──────────────────────────────
  emit(onEvent, jobId, "normalizer", "running", "Cleaning and deduplicating data...");
  const allNormalized = normalizeScoutResults(scoutResults);
  // Limit items based on depth to reduce analyst token cost
  const normalizedItems = allNormalized.slice(0, depthEstimate.maxItems);
  emit(onEvent, jobId, "normalizer", "done", `${normalizedItems.length} items normalized (${allNormalized.length} total, capped by ${depthEstimate.depth} depth)`);


  if (normalizedItems.length === 0) {
    throw new Error("No data collected from any scout. Please try a different query.");
  }

  // ── Step 4: Analysts (parallel) — with conversation context + skill specialization ──
  const skillMatches = detectSkills(safeQuery);
  const trendSkillCtx = getSkillContext(safeQuery, "trend");
  const sentimentSkillCtx = getSkillContext(safeQuery, "sentiment");
  const synthesisSkillCtx = getSkillContext(safeQuery, "synthesis");

  const queryWithContext = `${safeQuery}${contextSuffix}`;
  emit(onEvent, jobId, "analysts", "running", `Running ${plan.plan.analysts.length} analysts${memory.contextBlock ? " (with conversation context)" : ""}${skillMatches.length > 0 ? ` [skills: ${skillMatches.map(s => s.skill.id).join(", ")}]` : ""}...`);

  let trends: TrendAnalysis | undefined;
  let sentiment: SentimentResult | undefined;
  let viralBlueprint: ViralBlueprint | undefined;

  const analystPromises: Promise<void>[] = [];

  if (plan.plan.analysts.includes("trend")) {
    analystPromises.push(
      (async () => {
        emit(onEvent, jobId, "trend-analyst", "running", "Identifying patterns and trends...");
        const res = await runTrendAnalyst(normalizedItems, queryWithContext + trendSkillCtx);
        trends = res.analysis;
        totalTokens += res.tokenCount;
        emit(onEvent, jobId, "trend-analyst", "done", `Found ${trends.trends.length} trends`);
      })()
    );
  }

  if (plan.plan.analysts.includes("sentiment")) {
    analystPromises.push(
      (async () => {
        emit(onEvent, jobId, "sentiment-analyst", "running", "Analyzing sentiment across sources...");
        const res = await runSentimentAnalyst(normalizedItems, queryWithContext + sentimentSkillCtx);
        sentiment = res.analysis;
        totalTokens += res.tokenCount;
        emit(onEvent, jobId, "sentiment-analyst", "done", `Overall sentiment: ${sentiment.overall}`);
      })()
    );
  }

  if (plan.plan.analysts.includes("video")) {
    const videoItems = normalizedItems.filter(
      (item) => item.sourceType === "video"
    );
    if (videoItems.length > 0) {
      analystPromises.push(
        (async () => {
          emit(onEvent, jobId, "video-analyst", "running", "Analyzing video content for viral factors...");
          const res = await runVideoAnalyst(videoItems[0], queryWithContext);
          viralBlueprint = res.blueprint;
          totalTokens += res.tokenCount;
          emit(onEvent, jobId, "video-analyst", "done", `Viral Blueprint ready — ${viralBlueprint.viralFactors.length} viral factors identified`);
        })()
      );
    }
  }

  await Promise.allSettled(analystPromises);
  emit(onEvent, jobId, "analysts", "done", "Analysis complete");

  // ── Step 4.5: Analyst Debate Round (deep queries only) ──
  let debateResult: DebateResult | undefined;

  if (depthEstimate.depth === "deep" && trends && sentiment) {
    emit(onEvent, jobId, "debate", "running", "Cross-checking trend and sentiment analyses for contradictions...");
    try {
      debateResult = await runAnalystDebate(trends, sentiment, safeQuery);
      totalTokens += debateResult.tokenCount;
      const contraCount = debateResult.contradictions.length;
      const highSeverity = debateResult.contradictions.filter(c => c.severity === "high").length;
      emit(
        onEvent,
        jobId,
        "debate",
        "done",
        `Debate complete: ${contraCount} contradiction${contraCount !== 1 ? "s" : ""}${highSeverity > 0 ? ` (${highSeverity} high-severity)` : ""}, ${debateResult.supporting.length} supporting evidence`
      );
    } catch (err) {
      emit(onEvent, jobId, "debate", "failed", `Debate skipped: ${err instanceof Error ? err.message : "Unknown error"}`);
    }
  }

  // ── Step 5: Synthesizer ────────────────────────────
  // Inject debate context so the synthesizer accounts for contradictions
  const debateContext = debateResult && debateResult.contradictions.length > 0
    ? `\n\n[DEBATE FINDINGS]\nContradictions detected between analysts:\n${debateResult.contradictions.map(c => `- CONFLICT (${c.severity}): Trends say "${c.trendClaim}" but Sentiment says "${c.sentimentClaim}" — ${c.explanation}`).join("\n")}\nResolution guidance: ${debateResult.resolution}\nPlease address these contradictions in your synthesis.`
    : "";

  emit(onEvent, jobId, "synthesizer", "running", "Merging insights into unified report...");
  let { report: synthesis, tokenCount: synthTokens } = await runSynthesizer(
    normalizedItems,
    trends,
    sentiment,
    safeQuery + debateContext + synthesisSkillCtx
  );
  totalTokens += synthTokens;

  // ── Safety: Post-report PII redaction ──────────────
  synthesis = { ...synthesis, ...postReportGuard(synthesis) };

  emit(onEvent, jobId, "synthesizer", "done", `Report ready: ${synthesis.executiveSummary.length} key findings`);

  // ── Step 6: Critic (skipped for simple queries) ────
  let critic: CriticReport = { insights: [], overallQuality: -1 };
  if (depthEstimate.runCritic) {
    emit(onEvent, jobId, "critic", "running", "Verifying claims and scoring confidence...");
    const criticRes = await runCritic(synthesis, normalizedItems);
    critic = criticRes.critic;
    totalTokens += criticRes.tokenCount;
    emit(onEvent, jobId, "critic", "done", `Quality score: ${critic.overallQuality}/100`);
  } else {
    emit(onEvent, jobId, "critic", "skipped", `Skipped — ${depthEstimate.depth} depth does not require quality scoring`);
  }

  // ── Step 6.5: Self-Healing Loop (deep queries only) ─
  let healingApplied = false;
  let healingNotes = "";

  if (depthEstimate.enableHealing && critic.overallQuality >= 0 && critic.overallQuality < 50) {
    emit(onEvent, jobId, "healer", "running", `Quality ${critic.overallQuality}/100 is below threshold — running self-healing...`);

    const healing = await runSelfHealingLoop(
      critic,
      normalizedItems,
      safeQuery,
      trends,
      sentiment,
      synthesis
    );
    totalTokens += healing.extraTokens;

    if (healing.healed) {
      healingApplied = true;
      healingNotes = healing.healingNotes;

      // Apply healed outputs
      if (healing.updatedTrends) trends = healing.updatedTrends;
      if (healing.updatedSentiment) sentiment = healing.updatedSentiment;

      // If any analyst was re-run, re-synthesize + re-critique
      if (healing.healedAgent === "trend" || healing.healedAgent === "sentiment") {
        emit(onEvent, jobId, "synthesizer", "running", "Re-synthesizing with improved analysis...");
        const reSynth = await runSynthesizer(normalizedItems, trends, sentiment, safeQuery);
        synthesis = reSynth.report;
        totalTokens += reSynth.tokenCount;
        emit(onEvent, jobId, "synthesizer", "done", `Improved report: ${synthesis.executiveSummary.length} key findings`);
      } else if (healing.updatedSynthesis) {
        synthesis = healing.updatedSynthesis;
      }

      // Re-run critic on healed output
      emit(onEvent, jobId, "critic", "running", "Re-scoring healed report...");
      const reCritic = await runCritic(synthesis, normalizedItems);
      critic = reCritic.critic;
      totalTokens += reCritic.tokenCount;
      emit(onEvent, jobId, "critic", "done", `New quality score: ${critic.overallQuality}/100`);

      emit(onEvent, jobId, "healer", "done", `Self-healing complete: ${healing.healingNotes}`);
    } else {
      emit(onEvent, jobId, "healer", "done", "No healing applied — quality already acceptable");
    }
  }

  // ── Step 7: Strategist (skipped for simple queries) ─
  let actions: ActionPlan = { actions: [] };
  if (depthEstimate.runStrategist) {
    emit(onEvent, jobId, "strategist", "running", "Generating action recommendations...");
    const stratRes = await runStrategist(synthesis, critic);
    actions = stratRes.actions;
    totalTokens += stratRes.tokenCount;
    emit(onEvent, jobId, "strategist", "done", `${actions.actions.length} actions recommended`);
  } else {
    emit(onEvent, jobId, "strategist", "skipped", `Skipped — ${depthEstimate.depth} depth does not require strategy`);
  }

  const durationMs = Date.now() - startTime;
  emit(onEvent, jobId, "engine", "completed", `Done in ${(durationMs / 1000).toFixed(1)}s — ${totalTokens} tokens used (${depthEstimate.depth} depth)${healingApplied ? " + self-healing" : ""}`);

  return {
    plan,
    normalizedItems,
    trends,
    sentiment,
    viralBlueprint,
    synthesis,
    critic,
    actions,
    totalTokens,
    durationMs,
    routerConfidence: routerResult.confidence,
    routerReasoning: routerResult.reasoning,
    healingApplied,
    healingNotes,
    queryDepth: depthEstimate.depth,
    depthReasoning: depthEstimate.reasoning,
    debateResult,
    skillsDetected: skillMatches.map(s => s.skill.id),
  };
}
