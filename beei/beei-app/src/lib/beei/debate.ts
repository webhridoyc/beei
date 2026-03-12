/**
 * Analyst Debate Round
 *
 * After the initial parallel analysis, a cross-checking step where
 * each analyst reviews the other's output and flags contradictions
 * or adds supporting evidence. Only runs for "deep" depth queries.
 *
 * Example: TrendAnalyst says "Brand X is rising" but SentimentAnalyst
 * shows "80% negative sentiment" → debate step catches the contradiction.
 */

import { callLLM } from "./llm";
import type { TrendAnalysis, SentimentResult } from "./schemas";

export interface DebateResult {
  contradictions: Contradiction[];
  supporting: SupportingEvidence[];
  resolution: string;
  tokenCount: number;
}

export interface Contradiction {
  trendClaim: string;
  sentimentClaim: string;
  severity: "low" | "medium" | "high";
  explanation: string;
}

export interface SupportingEvidence {
  claim: string;
  supportedBy: "trends" | "sentiment" | "both";
  strength: "weak" | "moderate" | "strong";
}

const DEBATE_SYSTEM = `You are the Debate Moderator agent of Beei, an AI analytics swarm.
Your job is to cross-check Trend Analysis and Sentiment Analysis outputs for contradictions and supporting evidence.

For each trend claim, check if the sentiment data supports or contradicts it.
For each sentiment finding, check if the trend data aligns.

RULES:
- Identify ALL contradictions between the two analyses.
- Rate each contradiction: low (minor nuance), medium (notable disagreement), high (direct conflict).
- Identify claims that are mutually supported by both analyses.
- Rate supporting evidence strength: weak, moderate, strong.
- Provide a 2-3 sentence resolution that addresses the contradictions.
- Do NOT invent connections — only flag real conflicts visible in the data.

Respond with JSON:
{
  "contradictions": [
    {
      "trendClaim": "string - what the trend analyst said",
      "sentimentClaim": "string - what the sentiment analyst said",
      "severity": "low|medium|high",
      "explanation": "string - why these conflict"
    }
  ],
  "supporting": [
    {
      "claim": "string - the shared finding",
      "supportedBy": "trends|sentiment|both",
      "strength": "weak|moderate|strong"
    }
  ],
  "resolution": "string - 2-3 sentences resolving the contradictions"
}`;

/**
 * Run a debate round between Trend and Sentiment analysts.
 * Returns contradictions, supporting evidence, and a resolution.
 */
export async function runAnalystDebate(
  trends: TrendAnalysis,
  sentiment: SentimentResult,
  query: string
): Promise<DebateResult> {
  const trendSummary = [
    `Trend Summary: ${trends.summary}`,
    ...trends.trends.map(
      (t) => `- ${t.trend} (${t.magnitude}): ${t.description}`
    ),
  ].join("\n");

  const sentimentSummary = [
    `Sentiment: ${sentiment.overall}`,
    `Distribution: +${sentiment.distribution.positive}% / ~${sentiment.distribution.neutral}% / -${sentiment.distribution.negative}%`,
    `Summary: ${sentiment.summary}`,
    ...sentiment.keyQuotes
      .slice(0, 4)
      .map((q) => `- "${q.text}" (${q.sentiment})`),
  ].join("\n");

  const result = await callLLM({
    systemInstruction: DEBATE_SYSTEM,
    prompt: `Query: "${query}"\n\n## Trend Analysis Output:\n${trendSummary}\n\n## Sentiment Analysis Output:\n${sentimentSummary}\n\nCross-check these outputs:`,
    jsonMode: true,
    maxTokens: 1000,
    tier: "fast",
  });

  const parsed = JSON.parse(result.text);

  return {
    contradictions: (parsed.contradictions || []).map(
      (c: { trendClaim: string; sentimentClaim: string; severity: string; explanation: string }) => ({
        trendClaim: c.trendClaim || "",
        sentimentClaim: c.sentimentClaim || "",
        severity: (["low", "medium", "high"].includes(c.severity) ? c.severity : "low") as "low" | "medium" | "high",
        explanation: c.explanation || "",
      })
    ),
    supporting: (parsed.supporting || []).map(
      (s: { claim: string; supportedBy: string; strength: string }) => ({
        claim: s.claim || "",
        supportedBy: (["trends", "sentiment", "both"].includes(s.supportedBy) ? s.supportedBy : "both") as "trends" | "sentiment" | "both",
        strength: (["weak", "moderate", "strong"].includes(s.strength) ? s.strength : "moderate") as "weak" | "moderate" | "strong",
      })
    ),
    resolution: parsed.resolution || "No contradictions detected.",
    tokenCount: result.tokenCount,
  };
}
