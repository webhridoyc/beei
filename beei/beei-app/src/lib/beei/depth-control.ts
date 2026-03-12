/**
 * Adaptive Depth Control
 *
 * Estimates query complexity and scales the pipeline accordingly:
 * - simple:  1-2 scouts → trend analyst → synthesizer (skip critic/strategist)
 * - medium:  2-3 scouts → trend + sentiment → synthesizer → critic → strategist
 * - deep:    all scouts → all analysts → synthesizer → critic → self-healing → strategist
 *
 * This saves tokens and latency for simple queries while preserving
 * full depth for complex multi-brand comparisons.
 */

export type QueryDepth = "simple" | "medium" | "deep";

export interface DepthEstimate {
  depth: QueryDepth;
  reasoning: string;
  /** Whether to run the Critic agent */
  runCritic: boolean;
  /** Whether to run the Strategist agent */
  runStrategist: boolean;
  /** Whether self-healing is eligible (only for deep) */
  enableHealing: boolean;
  /** Max scouts allowed */
  maxScouts: number;
  /** Max items to pass to analysts */
  maxItems: number;
}

/**
 * Heuristic-based complexity estimator (zero LLM cost).
 * Runs before the Smart Router to set pipeline boundaries.
 */
export function estimateQueryDepth(query: string): DepthEstimate {
  const q = query.toLowerCase().trim();
  const wordCount = q.split(/\s+/).length;
  const urlCount = (q.match(/https?:\/\//g) || []).length;
  const hasBrandComparison = /\bvs\.?\b|\bversus\b|\bcompare\b|\bagainst\b/i.test(q);
  const brandCount = (q.match(/\b[A-Z][a-zA-Z]{2,}\b/g) || []).length;
  const hasMultiplePlatforms = (q.match(/\b(instagram|tiktok|youtube|twitter|x\.com|facebook|reddit|linkedin)\b/gi) || []).length > 1;
  const isDeepResearch = /\b(comprehensive|detailed|in-depth|full audit|deep dive|thorough|complete analysis)\b/i.test(q);
  const isSimpleQuestion = /^(what|who|where|when|how|is|are|does|do|can|show me)\b/i.test(q) && wordCount <= 8;

  let score = 0;

  // Word count signals
  if (wordCount <= 5) score -= 2;
  else if (wordCount <= 10) score += 0;
  else if (wordCount <= 20) score += 1;
  else score += 2;

  // URL presence
  score += urlCount * 1;

  // Brand complexity
  if (hasBrandComparison) score += 2;
  if (brandCount >= 3) score += 2;
  else if (brandCount >= 2) score += 1;

  // Platform complexity
  if (hasMultiplePlatforms) score += 1;

  // Explicit depth signals
  if (isDeepResearch) score += 3;
  if (isSimpleQuestion) score -= 2;

  // Determine depth
  let depth: QueryDepth;
  if (score <= 0) {
    depth = "simple";
  } else if (score <= 3) {
    depth = "medium";
  } else {
    depth = "deep";
  }

  const configs: Record<QueryDepth, Omit<DepthEstimate, "depth" | "reasoning">> = {
    simple: {
      runCritic: false,
      runStrategist: false,
      enableHealing: false,
      maxScouts: 2,
      maxItems: 5,
    },
    medium: {
      runCritic: true,
      runStrategist: true,
      enableHealing: false,
      maxScouts: 4,
      maxItems: 7,
    },
    deep: {
      runCritic: true,
      runStrategist: true,
      enableHealing: true,
      maxScouts: 8,
      maxItems: 10,
    },
  };

  return {
    depth,
    reasoning: `Score ${score}: ${wordCount} words, ${urlCount} URLs, ${brandCount} brands, comparison=${hasBrandComparison}, deepResearch=${isDeepResearch}`,
    ...configs[depth],
  };
}
