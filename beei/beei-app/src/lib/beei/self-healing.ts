/**
 * Self-Healing Loop
 *
 * When the Critic scores the report below a quality threshold,
 * this module identifies the weakest analyst output and re-runs it
 * with enhanced prompts that include the Critic's specific feedback.
 *
 * Max 1 retry per analysis to avoid infinite loops.
 */

import { callLLM } from "./llm";
import type {
  CriticReport,
  TrendAnalysis,
  SentimentResult,
  SynthesisReport,
  NormalizedItem,
} from "./schemas";

export interface HealingResult {
  healed: boolean;
  /** Which analyst was re-run (or null if none needed) */
  healedAgent: "trend" | "sentiment" | "synthesizer" | null;
  /** Updated analysis after healing */
  updatedTrends?: TrendAnalysis;
  updatedSentiment?: SentimentResult;
  updatedSynthesis?: SynthesisReport;
  /** New critic report after healing */
  updatedCritic?: CriticReport;
  /** Extra tokens used by the healing pass */
  extraTokens: number;
  /** Explanation of what was healed */
  healingNotes: string;
}

const QUALITY_THRESHOLD = 50;

/**
 * Determine if healing is needed and identify the weakest link.
 */
function diagnose(
  critic: CriticReport
): {
  needsHealing: boolean;
  weakestArea: "sources" | "authority" | "recency" | "consistency";
  flags: string[];
  lowestInsight: string | null;
} {
  if (critic.overallQuality >= QUALITY_THRESHOLD) {
    return {
      needsHealing: false,
      weakestArea: "sources",
      flags: [],
      lowestInsight: null,
    };
  }

  // Find the weakest scoring dimension across all insights
  const dimTotals = { sources: 0, authority: 0, recency: 0, consistency: 0 };
  const count = critic.insights.length || 1;

  for (const insight of critic.insights) {
    dimTotals.sources += insight.scoreBreakdown.sources;
    dimTotals.authority += insight.scoreBreakdown.authority;
    dimTotals.recency += insight.scoreBreakdown.recency;
    dimTotals.consistency += insight.scoreBreakdown.consistency;
  }

  const dimAvgs = {
    sources: dimTotals.sources / count,
    authority: dimTotals.authority / count,
    recency: dimTotals.recency / count,
    consistency: dimTotals.consistency / count,
  };

  const weakestArea = (
    Object.entries(dimAvgs) as [keyof typeof dimAvgs, number][]
  ).sort((a, b) => a[1] - b[1])[0][0];

  // Collect all flags
  const flags = critic.insights.flatMap((i) => i.flags);

  // Find lowest-scoring insight
  const sorted = [...critic.insights].sort(
    (a, b) => a.confidenceScore - b.confidenceScore
  );
  const lowestInsight = sorted[0]?.text || null;

  return { needsHealing: true, weakestArea, flags, lowestInsight };
}

/**
 * Run the self-healing loop. Returns improved results or original if no healing needed.
 */
export async function runSelfHealingLoop(
  critic: CriticReport,
  items: NormalizedItem[],
  query: string,
  trends: TrendAnalysis | undefined,
  sentiment: SentimentResult | undefined,
  synthesis: SynthesisReport
): Promise<HealingResult> {
  const diagnosis = diagnose(critic);

  if (!diagnosis.needsHealing) {
    return {
      healed: false,
      healedAgent: null,
      extraTokens: 0,
      healingNotes: `Quality ${critic.overallQuality}/100 is above threshold (${QUALITY_THRESHOLD}). No healing needed.`,
    };
  }

  let extraTokens = 0;
  const feedbackBlock = buildFeedbackBlock(critic, diagnosis);

  // Decide which agent to re-run based on diagnosis
  // If sources are weak → re-run trend analyst (needs better evidence)
  // If consistency is weak → re-run sentiment analyst (conflicting signals)
  // If authority/recency are weak → re-run synthesizer (better source selection)
  let healedAgent: "trend" | "sentiment" | "synthesizer";

  if (
    diagnosis.weakestArea === "sources" &&
    trends
  ) {
    healedAgent = "trend";
  } else if (
    diagnosis.weakestArea === "consistency" &&
    sentiment
  ) {
    healedAgent = "sentiment";
  } else {
    healedAgent = "synthesizer";
  }

  if (healedAgent === "trend" && trends) {
    const enhanced = await rerunTrendAnalyst(items, query, feedbackBlock);
    extraTokens += enhanced.tokenCount;
    return {
      healed: true,
      healedAgent: "trend",
      updatedTrends: enhanced.analysis,
      extraTokens,
      healingNotes: `Re-ran Trend Analyst. Critic flagged: ${diagnosis.flags.slice(0, 3).join("; ") || "low source quality"}. Quality was ${critic.overallQuality}/100.`,
    };
  }

  if (healedAgent === "sentiment" && sentiment) {
    const enhanced = await rerunSentimentAnalyst(items, query, feedbackBlock);
    extraTokens += enhanced.tokenCount;
    return {
      healed: true,
      healedAgent: "sentiment",
      updatedSentiment: enhanced.analysis,
      extraTokens,
      healingNotes: `Re-ran Sentiment Analyst. Critic flagged: ${diagnosis.flags.slice(0, 3).join("; ") || "inconsistent signals"}. Quality was ${critic.overallQuality}/100.`,
    };
  }

  // Default: re-run synthesizer with critic feedback
  const enhanced = await rerunSynthesizer(
    items,
    trends,
    sentiment,
    query,
    feedbackBlock
  );
  extraTokens += enhanced.tokenCount;
  return {
    healed: true,
    healedAgent: "synthesizer",
    updatedSynthesis: enhanced.report,
    extraTokens,
    healingNotes: `Re-ran Synthesizer with Critic feedback. Quality was ${critic.overallQuality}/100. Flags: ${diagnosis.flags.slice(0, 3).join("; ") || "overall quality below threshold"}.`,
  };
}

function buildFeedbackBlock(
  critic: CriticReport,
  diagnosis: ReturnType<typeof diagnose>
): string {
  const lines = [
    `⚠️ QUALITY FEEDBACK FROM CRITIC (score: ${critic.overallQuality}/100):`,
    `Weakest dimension: ${diagnosis.weakestArea}`,
  ];

  if (diagnosis.flags.length > 0) {
    lines.push(`Flags: ${diagnosis.flags.slice(0, 5).join("; ")}`);
  }

  if (diagnosis.lowestInsight) {
    lines.push(
      `Lowest-confidence claim: "${diagnosis.lowestInsight}"`
    );
  }

  lines.push(
    "",
    "INSTRUCTION: Improve your output by addressing these issues.",
    "- Cite more specific sources for each claim.",
    "- Remove or qualify any unsupported statements.",
    "- Ensure evidence directly maps to conclusions.",
    "- Prefer recent and authoritative sources."
  );

  return lines.join("\n");
}

// ── Enhanced re-run functions with feedback injection ──────────

async function rerunTrendAnalyst(
  items: NormalizedItem[],
  query: string,
  feedback: string
): Promise<{ analysis: TrendAnalysis; tokenCount: number }> {
  const dataContext = items
    .slice(0, 7) // Use more items on retry
    .map(
      (item, i) =>
        `[${i + 1}] ${item.title}\n${item.sourceUrl}\n${item.content.slice(0, 400)}`
    )
    .join("\n\n");

  const result = await callLLM({
    systemInstruction: `You are the Trend Analyst agent of Beei (ENHANCED RETRY MODE).
Analyze the provided data and identify the top trends.

Rules:
- Identify 3-7 key trends from the data.
- Each trend MUST have concrete evidence with SPECIFIC data points from sources.
- Include source URLs for EVERY trend — unsourced trends will be rejected.
- Classify each trend's magnitude: "rising", "stable", or "declining".
- Provide a brief overall summary.
- Do NOT invent any data. Only report what is supported by the sources.

${feedback}

Respond with JSON:
{
  "trends": [{ "trend": "string", "description": "string", "evidence": ["string"], "sourceUrls": ["string"], "magnitude": "rising|stable|declining" }],
  "summary": "string"
}`,
    prompt: `Query: "${query}"\n\n${dataContext}\n\nIdentify trends (improved version):`,
    jsonMode: true,
    maxTokens: 1800,
  });

  return { analysis: JSON.parse(result.text) as TrendAnalysis, tokenCount: result.tokenCount };
}

async function rerunSentimentAnalyst(
  items: NormalizedItem[],
  query: string,
  feedback: string
): Promise<{ analysis: SentimentResult; tokenCount: number }> {
  const dataContext = items
    .slice(0, 7)
    .map(
      (item, i) =>
        `[${i + 1}] ${item.sourceUrl}\n${item.content.slice(0, 400)}`
    )
    .join("\n\n");

  const result = await callLLM({
    systemInstruction: `You are the Sentiment Analyst agent of Beei (ENHANCED RETRY MODE).
Analyze the provided data to determine overall sentiment and key quotes.

Rules:
- Classify overall sentiment as "positive", "neutral", "negative", or "mixed".
- Provide distribution percentages that sum to 100.
- Extract 3-6 key quotes that represent different sentiments.
- Each quote MUST include its source URL — unattributed quotes will be rejected.
- Ensure distribution matches the actual data, not assumptions.
- Provide a brief summary.
- Do NOT invent quotes.

${feedback}

Respond with JSON:
{
  "overall": "positive|neutral|negative|mixed",
  "distribution": { "positive": number, "neutral": number, "negative": number },
  "keyQuotes": [{ "text": "string", "sentiment": "positive|neutral|negative", "sourceUrl": "string" }],
  "summary": "string"
}`,
    prompt: `Query: "${query}"\n\n${dataContext}\n\nAnalyze sentiment (improved version):`,
    jsonMode: true,
    maxTokens: 1200,
  });

  return { analysis: JSON.parse(result.text) as SentimentResult, tokenCount: result.tokenCount };
}

async function rerunSynthesizer(
  items: NormalizedItem[],
  trends: TrendAnalysis | undefined,
  sentiment: SentimentResult | undefined,
  query: string,
  feedback: string
): Promise<{ report: SynthesisReport; tokenCount: number }> {
  const parts: string[] = [];

  if (trends) {
    parts.push(
      `## Trend Analysis\n${trends.summary}\n\nTrends:\n${trends.trends
        .map(
          (t) =>
            `- ${t.trend} (${t.magnitude}): ${t.description}\n  Evidence: ${t.evidence.join("; ")}\n  Sources: ${t.sourceUrls.join(", ")}`
        )
        .join("\n")}`
    );
  }

  if (sentiment) {
    parts.push(
      `## Sentiment Analysis\nOverall: ${sentiment.overall}\nDistribution: +${sentiment.distribution.positive}% / ~${sentiment.distribution.neutral}% / -${sentiment.distribution.negative}%\n${sentiment.summary}`
    );
  }

  const sourceSummary = items
    .slice(0, 7)
    .map(
      (item) => `- ${item.title}: ${item.content.slice(0, 200)} [${item.sourceUrl}]`
    )
    .join("\n");

  const result = await callLLM({
    systemInstruction: `You are the Synthesizer Agent of Beei (ENHANCED RETRY MODE).
Merge analyst outputs into a single, coherent executive report.

Rules:
- Create an executive summary of 3-5 bullet points. Each bullet ≤25 words.
- Create 2-4 detailed sections with title, content, and source citations.
- Include methodology section.
- EVERY claim MUST be backed by a [Source: title](url) citation.
- Remove any claim that cannot be directly traced to source data.
- Resolve contradictions by noting both perspectives with sources.

${feedback}

Respond with JSON:
{
  "executiveSummary": ["string"],
  "detailedSections": [{ "title": "string", "content": "string", "sources": ["url"] }],
  "methodology": "string"
}`,
    prompt: `Query: "${query}"\n\n${parts.join("\n\n")}\n\nSources (${items.length} total):\n${sourceSummary}\n\nSynthesize (improved version):`,
    jsonMode: true,
    maxTokens: 2200,
  });

  return { report: JSON.parse(result.text) as SynthesisReport, tokenCount: result.tokenCount };
}
