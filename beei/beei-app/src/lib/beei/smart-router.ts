/**
 * Smart Router — LLM-powered query classification
 *
 * Replaces the regex-based Commander with an LLM call that:
 * 1. Classifies intent with confidence scoring
 * 2. Handles multi-intent queries (e.g. "compare Nike TikTok vs Adidas Instagram")
 * 3. Uses conversation context for follow-up resolution
 * 4. Dynamically selects scouts and analysts based on actual query semantics
 */

import { callLLM } from "./llm";
import type { CommanderPlan } from "./schemas";

export interface RouterResult {
  plan: CommanderPlan;
  confidence: number;
  reasoning: string;
  /** Why these specific tools were chosen */
  toolReasoning: string;
  /** Token cost from the router LLM call */
  tokenCount: number;
  /** Whether the query was resolved using conversation context */
  usedContext: boolean;
}

const ROUTER_SYSTEM = `You are the intelligent query router for Beei, an AI analytics swarm.
Your job is to analyze the user's query and decide:
1. What is the user's PRIMARY intent?
2. What data scouts should be deployed?
3. What analysis agents are needed?

You receive the conversation history (if any) for context, which helps you resolve follow-up queries like "now do the same for Adidas" or "compare that with last month".

INTENT TYPES:
- social_analysis: Social media analysis (engagement, followers, posts, reels, stories)
- competitor_analysis: Comparing brands/companies, benchmarking, vs. analysis
- market_research: Industry trends, growth, landscape, sector analysis
- conversion_audit: Landing pages, funnels, bounce rates, CRO
- general: Everything else (broad research, multi-topic queries)

SCOUT TYPES (data gathering, can pick multiple):
- search: DuckDuckGo web search results
- web: Full page scraping for deep content extraction
- social: Social platform specific data (Instagram, TikTok, X, etc.)
- competitor: Competitor website analysis
- video: YouTube/TikTok video metadata & transcript extraction

ANALYST TYPES (can pick multiple):
- trend: Pattern and trend identification
- sentiment: Sentiment analysis with quote extraction
- video: Video content viral blueprint analysis

RULES:
- Pick 1-5 scouts based on actual query needs. Don't over-deploy.
- RANK scouts by priority — most important first. Lower-priority scouts may be dropped for simple queries.
- For simple queries, 1-2 scouts is enough.
- For complex multi-brand comparisons, deploy scouts per brand.
- Always include "search" as a baseline scout unless query is purely about a specific URL.
- If the query mentions video platforms or video URLs, include video analyst.
- If conversation context mentions prior analysis, build on it (don't re-analyze the same thing).
- Provide a confidence score 0-100 for your classification.
- If confidence < 50, default to "general" intent with search + web scouts.
- Include a "toolReasoning" field explaining WHY you chose each scout/analyst.

Respond ONLY with JSON:
{
  "intent": "social_analysis|competitor_analysis|market_research|conversion_audit|general",
  "confidence": 0-100,
  "reasoning": "1-2 sentences explaining your classification",
  "toolReasoning": "1-2 sentences explaining why you chose these specific scouts and analysts",
  "entities": {
    "brands": ["string"],
    "platforms": ["string"],
    "timeframe": "string",
    "region": "string",
    "urls": ["string"]
  },
  "scouts": [
    { "type": "search|web|social|competitor|video", "target": "string - what to search/scrape", "priority": 1 }
  ],
  "analysts": ["trend", "sentiment", "video"]
}`;

// URL patterns for automatic video detection (still needed for URL extraction)
const VIDEO_URL_PATTERNS = [
  /youtube\.com\/watch\?v=/i,
  /youtu\.be\//i,
  /youtube\.com\/shorts\//i,
  /tiktok\.com\/@[^/]+\/video\//i,
  /instagram\.com\/reel\//i,
  /facebook\.com\/.*\/videos\//i,
  /fb\.watch\//i,
];

function extractUrls(query: string): string[] {
  return query.match(/https?:\/\/[^\s"']+/gi) || [];
}

function detectVideoUrls(query: string): string[] {
  const urls = extractUrls(query);
  return urls.filter((url) =>
    VIDEO_URL_PATTERNS.some((pattern) => pattern.test(url))
  );
}

/**
 * LLM-powered smart router that replaces the regex-based Commander.
 * Falls back to the regex Commander if the LLM call fails.
 */
export async function runSmartRouter(
  query: string,
  conversationContext?: string
): Promise<RouterResult> {
  const videoUrls = detectVideoUrls(query);
  const allUrls = extractUrls(query);

  // Build the prompt with optional conversation context
  const contextSection = conversationContext
    ? `\n\nCONVERSATION HISTORY:\n${conversationContext}\n\n---\nThe user's NEW query is below. Use the conversation history to resolve references like "that", "them", "same brand", "compare with...", etc.`
    : "";

  const prompt = `${contextSection}\n\nUser Query: "${query}"${
    allUrls.length > 0 ? `\n\nDetected URLs: ${allUrls.join(", ")}` : ""
  }${
    videoUrls.length > 0
      ? `\nVideo URLs detected: ${videoUrls.join(", ")}`
      : ""
  }\n\nClassify this query and plan the scout/analyst deployment:`;

  try {
    const result = await callLLM({
      systemInstruction: ROUTER_SYSTEM,
      prompt,
      jsonMode: true,
      maxTokens: 800,
      tier: "fast",
    });

    const parsed = JSON.parse(result.text);

    // Validate the response structure
    const intent = validateIntent(parsed.intent);
    const confidence = Math.min(100, Math.max(0, parsed.confidence ?? 50));
    const reasoning = parsed.reasoning ?? "LLM classification";

    // Build the CommanderPlan from LLM output
    type ScoutType = "web" | "search" | "social" | "competitor" | "video";
    type AnalystType = "trend" | "sentiment" | "video";

    const validScoutTypes = new Set(["web", "search", "social", "competitor", "video"]);
    const validAnalystTypes = new Set(["trend", "sentiment", "video"]);

    const scouts: { type: ScoutType; target: string }[] = (parsed.scouts || [])
      .filter(
        (s: { type: string; target: string }) =>
          validScoutTypes.has(s.type) && s.target
      )
      .map((s: { type: string; target: string }) => ({
        type: s.type as ScoutType,
        target: s.target,
      }));

    // Ensure at least one scout
    if (scouts.length === 0) {
      scouts.push({ type: "search", target: query });
    }

    // Ensure video scouts for detected video URLs
    for (const url of videoUrls) {
      if (!scouts.some((s) => s.type === "video" && s.target === url)) {
        scouts.push({ type: "video", target: url });
      }
    }

    const analysts: AnalystType[] = (parsed.analysts || []).filter(
      (a: string) => validAnalystTypes.has(a)
    ) as AnalystType[];

    // Ensure at least trend analyst
    if (analysts.length === 0) {
      analysts.push("trend");
    }

    // Ensure video analyst if video scouts exist
    if (
      scouts.some((s) => s.type === "video") &&
      !analysts.includes("video")
    ) {
      analysts.push("video");
    }

    const plan: CommanderPlan = {
      intent,
      entities: {
        brands: parsed.entities?.brands || [],
        platforms: parsed.entities?.platforms || [],
        timeframe: parsed.entities?.timeframe || "last 7 days",
        region: parsed.entities?.region || "global",
        urls: allUrls,
      },
      plan: { scouts, analysts },
    };

    return {
      plan,
      confidence,
      reasoning,
      toolReasoning: parsed.toolReasoning ?? "Dynamic tool selection based on query analysis",
      tokenCount: result.tokenCount,
      usedContext: !!conversationContext,
    };
  } catch (err) {
    console.warn(
      "Smart Router LLM failed, falling back to regex Commander:",
      err instanceof Error ? err.message : err
    );
    return fallbackRegexRouter(query);
  }
}

function validateIntent(
  raw: string
): CommanderPlan["intent"] {
  const valid = [
    "social_analysis",
    "market_research",
    "conversion_audit",
    "competitor_analysis",
    "general",
  ];
  return valid.includes(raw) ? (raw as CommanderPlan["intent"]) : "general";
}

/**
 * Fallback: original regex-based routing (zero tokens, instant).
 * Used when LLM call fails or is unavailable.
 */
function fallbackRegexRouter(query: string): RouterResult {
  const { runCommander } = require("./agents/commander");

  // We can't await inside this sync context, but runCommander is actually
  // returning a promise. Since we're already in an async flow, the caller
  // will need to handle this as a promise. We use a synchronous heuristic instead.
  const q = query.toLowerCase();
  let intent: CommanderPlan["intent"] = "general";

  if (/\b(convert|conversion|cro|bounce rate|landing page|funnel|checkout)\b/.test(q)) intent = "conversion_audit";
  else if (/\b(competitor|vs\.?|versus|compare|comparison|against)\b/.test(q)) intent = "competitor_analysis";
  else if (/\b(social|engagement|followers|likes|shares|post|reel|story|tiktok|instagram)\b/.test(q)) intent = "social_analysis";
  else if (/\b(market|industry|sector|trend|research|landscape|growth)\b/.test(q)) intent = "market_research";

  type ScoutType = "web" | "search" | "social" | "competitor" | "video";
  type AnalystType = "trend" | "sentiment" | "video";
  const scouts: { type: ScoutType; target: string }[] = [
    { type: "search", target: query },
  ];
  const analysts: AnalystType[] = ["trend"];

  if (intent === "social_analysis" || /\b(social|instagram|tiktok|twitter)\b/.test(q)) {
    scouts.push({ type: "social", target: query });
    analysts.push("sentiment");
  }
  if (intent === "competitor_analysis") {
    scouts.push({ type: "web", target: query });
  }
  if (/\b(video|youtube|tiktok|reel|shorts)\b/.test(q)) {
    scouts.push({ type: "social", target: `${query} video` });
  }
  if (!analysts.includes("sentiment") && intent !== "conversion_audit") {
    analysts.push("sentiment");
  }

  const videoUrls = detectVideoUrls(query);
  for (const url of videoUrls) {
    scouts.push({ type: "video", target: url });
    if (!analysts.includes("video")) analysts.push("video");
  }

  return {
    plan: {
      intent,
      entities: {
        brands: [],
        platforms: [],
        timeframe: "last 7 days",
        region: "global",
        urls: extractUrls(query),
      },
      plan: { scouts, analysts },
    },
    confidence: 40,
    reasoning: "Regex fallback — LLM router was unavailable",
    toolReasoning: "Pattern-matched scouts from query keywords (fallback mode)",
    tokenCount: 0,
    usedContext: false,
  };
}
