import type { CommanderPlan } from "../schemas";

// URL patterns for automatic video detection
const VIDEO_URL_PATTERNS = [
  /youtube\.com\/watch\?v=/i,
  /youtu\.be\//i,
  /youtube\.com\/shorts\//i,
  /tiktok\.com\/@[^/]+\/video\//i,
  /instagram\.com\/reel\//i,
  /facebook\.com\/.*\/videos\//i,
  /fb\.watch\//i,
];

const SOCIAL_PLATFORMS = ["instagram", "tiktok", "youtube", "twitter", "x.com", "facebook", "reddit", "linkedin"];

function extractUrls(query: string): string[] {
  return query.match(/https?:\/\/[^\s"']+/gi) || [];
}

function detectVideoUrls(query: string): string[] {
  const urls = extractUrls(query);
  return urls.filter((url) =>
    VIDEO_URL_PATTERNS.some((pattern) => pattern.test(url))
  );
}

function detectIntent(query: string): CommanderPlan["intent"] {
  const q = query.toLowerCase();
  if (/\b(convert|conversion|cro|bounce rate|landing page|funnel|checkout)\b/.test(q)) return "conversion_audit";
  if (/\b(competitor|vs\.?|versus|compare|comparison|against)\b/.test(q)) return "competitor_analysis";
  if (/\b(social|engagement|followers|likes|shares|post|reel|story|tiktok|instagram)\b/.test(q)) return "social_analysis";
  if (/\b(market|industry|sector|trend|research|landscape|growth)\b/.test(q)) return "market_research";
  return "general";
}

function extractBrands(query: string): string[] {
  // Extract capitalized words that look like brand names (2+ chars, not common words)
  const stopWords = new Set(["the", "and", "for", "this", "that", "what", "how", "why", "are", "was", "with", "from", "about", "analyze", "analysis", "compare", "week", "month", "today", "trending", "topics", "engagement", "social", "media", "market", "video"]);
  const words = query.match(/\b[A-Z][a-zA-Z]{1,}\b/g) || [];
  return [...new Set(words.filter((w) => !stopWords.has(w.toLowerCase())))];
}

function extractPlatforms(query: string): string[] {
  const q = query.toLowerCase();
  return SOCIAL_PLATFORMS.filter((p) => q.includes(p));
}

function extractTimeframe(query: string): string {
  const q = query.toLowerCase();
  if (/today|last 24|24 hours/.test(q)) return "today";
  if (/this week|last 7|past week/.test(q)) return "this week";
  if (/this month|last 30|past month/.test(q)) return "this month";
  if (/this year|last 12 months|past year/.test(q)) return "this year";
  return "last 7 days";
}

export async function runCommander(
  query: string
): Promise<{ plan: CommanderPlan; tokenCount: number }> {
  const videoUrls = detectVideoUrls(query);
  const allUrls = extractUrls(query);
  const nonVideoUrls = allUrls.filter((u) => !videoUrls.includes(u));
  const intent = detectIntent(query);
  const brands = extractBrands(query);
  const platforms = extractPlatforms(query);
  const timeframe = extractTimeframe(query);

  type ScoutType = "web" | "search" | "social" | "competitor" | "video";
  type AnalystType = "trend" | "sentiment" | "video";
  const scouts: { type: ScoutType; target: string }[] = [];
  const analysts: AnalystType[] = [];

  // Always add a search scout
  scouts.push({ type: "search", target: query });

  // Video URLs → video scout
  for (const url of videoUrls) {
    scouts.push({ type: "video", target: url });
    if (!analysts.includes("video")) analysts.push("video");
  }

  // Non-video URLs → competitor scout
  for (const url of nonVideoUrls) {
    scouts.push({ type: "competitor", target: url });
  }

  // Social platforms mentioned → social scout per brand or platform
  if (platforms.length > 0 || intent === "social_analysis") {
    if (brands.length > 0) {
      for (const brand of brands) {
        scouts.push({ type: "social", target: `${brand} ${platforms[0] || "social media"}` });
      }
    } else {
      scouts.push({ type: "social", target: query });
    }
    if (!analysts.includes("sentiment")) analysts.push("sentiment");
  }

  // Competitor/comparison → web scouts for each brand
  if (intent === "competitor_analysis" && brands.length >= 2) {
    for (const brand of brands) {
      scouts.push({ type: "web", target: `${brand} market analysis` });
    }
  }

  // Market research → add web scout
  if (intent === "market_research") {
    scouts.push({ type: "web", target: query });
  }

  // Default analysts
  if (!analysts.includes("trend")) analysts.push("trend");
  if (!analysts.includes("sentiment") && intent !== "conversion_audit") analysts.push("sentiment");

  // Video keyword in query without URL
  if (/\b(video|youtube|tiktok|reel|shorts)\b/i.test(query) && videoUrls.length === 0) {
    scouts.push({ type: "social", target: `${query} video` });
  }

  const plan: CommanderPlan = {
    intent,
    entities: {
      brands,
      platforms,
      timeframe,
      region: "global",
      urls: allUrls,
    },
    plan: {
      scouts,
      analysts,
    },
  };

  // No LLM needed — pure code-based routing (0 tokens, instant)
  return { plan, tokenCount: 0 };
}
