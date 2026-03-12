/**
 * Skill Specialization Modules
 *
 * Domain-specific knowledge fragments injected into analyst prompts
 * to improve output quality for specific industries/topics.
 *
 * The Smart Router detects the domain, the skill module provides
 * specialized prompt context that analysts use for better analysis.
 */

// ━━ Skill Registry ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export interface Skill {
  id: string;
  name: string;
  /** Keywords that trigger this skill (matched against query) */
  triggers: string[];
  /** Extra context injected into trend analyst prompt */
  trendContext: string;
  /** Extra context injected into sentiment analyst prompt */
  sentimentContext: string;
  /** Extra context injected into synthesizer prompt */
  synthesisContext: string;
}

export interface SkillMatch {
  skill: Skill;
  matchedTriggers: string[];
  confidence: number;
}

// ━━ Built-in Skills ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const ECOMMERCE_SKILL: Skill = {
  id: "ecommerce",
  name: "E-Commerce & Retail",
  triggers: [
    "amazon", "shopify", "ecommerce", "e-commerce", "product launch",
    "dropshipping", "retail", "sales trend", "customer review", "buy",
    "pricing", "marketplace", "conversion rate", "cart", "aov",
  ],
  trendContext: `You are analyzing e-commerce/retail data. Pay special attention to:
- Purchase intent signals vs. window-shopping engagement
- Seasonal and promotional cycle patterns
- Price sensitivity indicators and competitor pricing mentions
- Supply chain or fulfillment-related sentiment shifts
- Customer lifetime value signals in repeat-buyer mentions`,
  sentimentContext: `For e-commerce analysis, differentiate between:
- Product sentiment (quality, features, value) vs. brand sentiment (trust, loyalty)
- Pre-purchase intent sentiment vs. post-purchase satisfaction
- Review authenticity signals (incentivized, verified purchase, etc.)
- Customer service experience mentions separate from product quality`,
  synthesisContext: `In your e-commerce synthesis, ensure you cover:
- Purchase funnel implications (awareness → consideration → conversion)
- Competitive positioning insights
- Price-value perception analysis
- Actionable recommendations for product listing or campaign optimization`,
};

const CRYPTO_SKILL: Skill = {
  id: "crypto",
  name: "Crypto & Web3",
  triggers: [
    "bitcoin", "btc", "ethereum", "eth", "crypto", "blockchain",
    "defi", "nft", "web3", "token", "altcoin", "solana", "sol",
    "binance", "coinbase", "staking", "mining", "wallet",
  ],
  trendContext: `You are analyzing crypto/Web3 data. Focus on:
- FOMO vs. FUD cycle detection (fear, uncertainty, doubt)
- Whale wallet activity mentions and on-chain signals
- Regulatory news impact on market sentiment
- Technology upgrade/roadmap mentions (halvings, merges, L2s)
- Distinguish between speculative hype and genuine adoption signals`,
  sentimentContext: `For crypto analysis, be aware of:
- Shill culture: many positive posts are financially motivated; flag potential bias
- Polarization: crypto communities tend to extreme positive/negative with little neutral
- Separate technical analysis sentiment from fundamental analysis sentiment
- Watch for influencer-driven pump patterns vs. organic community growth`,
  synthesisContext: `In your crypto synthesis:
- Clearly separate SPECULATION from VERIFIED facts
- Flag regulatory risk factors explicitly
- Note the time-sensitivity of crypto data (things change fast)
- Include risk disclaimers for any actionable recommendations`,
};

const HEALTHCARE_SKILL: Skill = {
  id: "healthcare",
  name: "Healthcare & Pharma",
  triggers: [
    "health", "medical", "pharma", "drug", "fda", "clinical trial",
    "hospital", "patient", "doctor", "treatment", "diagnosis",
    "vaccine", "therapy", "biotech", "wellness", "supplement",
  ],
  trendContext: `You are analyzing healthcare/pharma data. Key considerations:
- Distinguish between peer-reviewed evidence and anecdotal reports
- Regulatory milestones (FDA approvals, clinical trial phases)
- Patient outcome data vs. stock/market performance data
- Public health trends vs. individual product trends
- Safety signal monitoring (adverse events, recalls)`,
  sentimentContext: `For healthcare analysis:
- Weigh expert/clinical opinions significantly higher than consumer opinions
- Be sensitive to misinformation patterns (especially around treatments/vaccines)
- Separate patient experience sentiment from clinical efficacy data
- Note any potential conflicts of interest in positive/negative coverage`,
  synthesisContext: `Critical for healthcare synthesis:
- NEVER provide medical advice or treatment recommendations
- Clearly distinguish evidence quality levels (RCT > observational > anecdotal)
- Flag misinformation or unverified health claims found in the data
- Include appropriate disclaimers about consulting healthcare professionals`,
};

const SAAS_SKILL: Skill = {
  id: "saas",
  name: "SaaS & Technology",
  triggers: [
    "saas", "software", "app", "platform", "api", "startup",
    "subscription", "churn", "mrr", "arr", "onboarding",
    "devtools", "developer", "cloud", "ai tool", "automation",
  ],
  trendContext: `You are analyzing SaaS/technology data. Focus on:
- Product-market fit signals (organic growth mentions vs. paid acquisition)
- Feature request patterns and unmet needs
- Competitive landscape shifts (switching mentions, migration patterns)
- Developer adoption signals (GitHub stars, community activity, docs quality)
- Pricing model sentiment (freemium, per-seat, usage-based)`,
  sentimentContext: `For SaaS analysis:
- Separate "love the product" from "love the company/team" sentiment
- User reviews on G2/Capterra carry different weight than Twitter mentions
- Bug/reliability complaints often have outsized negative impact vs. positive features
- Distinguish between power-user sentiment and new-user sentiment`,
  synthesisContext: `In your SaaS synthesis:
- Map findings to SaaS metrics (churn risk, expansion signals, NPS indicators)
- Identify competitive moats and vulnerability points
- Separate product feedback from go-to-market feedback
- Flag any platform dependency risks mentioned`,
};

const ENTERTAINMENT_SKILL: Skill = {
  id: "entertainment",
  name: "Entertainment & Media",
  triggers: [
    "movie", "film", "netflix", "youtube", "tiktok", "instagram",
    "influencer", "creator", "content", "viral", "streaming",
    "music", "spotify", "gaming", "twitch", "podcast",
  ],
  trendContext: `You are analyzing entertainment/media data. Key patterns:
- Virality lifecycle stages (emerging → peak → decline → nostalgia)
- Platform-specific trend dynamics (TikTok trends ≠ YouTube trends)
- Creator vs. content separation (is the person or the content trending?)
- Cross-platform migration patterns (trends jumping between platforms)
- Seasonal content cycles and event-driven spikes`,
  sentimentContext: `For entertainment analysis:
- Engagement metrics (likes, shares) don't always equal positive sentiment
- Controversial content often generates mixed sentiment with high engagement
- Fandom polarization: passionate fans can skew sentiment dramatically
- Distinguish between critical reception and audience reception`,
  synthesisContext: `In your entertainment synthesis:
- Identify the virality stage and predict trajectory
- Separate organic buzz from paid/promoted content
- Note cultural context that may affect interpretation
- Highlight cross-platform narrative differences`,
};

const FINANCE_SKILL: Skill = {
  id: "finance",
  name: "Finance & Investing",
  triggers: [
    "stock", "market", "invest", "trading", "portfolio", "dividend",
    "earnings", "ipo", "fed", "interest rate", "inflation",
    "fintech", "banking", "hedge fund", "etf", "bond",
  ],
  trendContext: `You are analyzing finance/investment data. Focus on:
- Earnings season impact and forward guidance signals
- Macro-economic indicator mentions (rates, inflation, employment)
- Institutional vs. retail investor sentiment differences
- Technical analysis popularity vs. fundamental analysis mentions
- Regulatory/policy change impacts on specific sectors`,
  sentimentContext: `For finance analysis:
- Separate research-backed analysis from speculation
- Reddit/social media finance sentiment often amplifies extremes
- Bull/bear bias detection in source material
- Distinguish between short-term trading sentiment and long-term investment thesis`,
  synthesisContext: `Critical for finance synthesis:
- NEVER provide specific investment advice or price predictions
- Clearly state that past performance doesn't predict future results
- Flag speculative claims vs. data-backed observations
- Include standard financial disclaimers`,
};

// ━━ Skill Registry & Matching ━━━━━━━━━━━━━━━━━━━━

const SKILL_REGISTRY: Skill[] = [
  ECOMMERCE_SKILL,
  CRYPTO_SKILL,
  HEALTHCARE_SKILL,
  SAAS_SKILL,
  ENTERTAINMENT_SKILL,
  FINANCE_SKILL,
];

/**
 * Detect which skills match a query based on trigger keywords.
 * Returns matched skills sorted by confidence (most relevant first).
 */
export function detectSkills(query: string): SkillMatch[] {
  const queryLower = query.toLowerCase();

  const matches: SkillMatch[] = [];

  for (const skill of SKILL_REGISTRY) {
    const matched = skill.triggers.filter((t) => queryLower.includes(t));
    if (matched.length > 0) {
      const confidence = Math.min(100, matched.length * 25);
      matches.push({ skill, matchedTriggers: matched, confidence });
    }
  }

  return matches.sort((a, b) => b.confidence - a.confidence);
}

/**
 * Build combined skill context for a specific analyst type.
 * Only the top 2 skills are used to avoid context overload.
 */
export function getSkillContext(
  query: string,
  analystType: "trend" | "sentiment" | "synthesis"
): string {
  const matches = detectSkills(query).slice(0, 2);
  if (matches.length === 0) return "";

  const contextKey =
    analystType === "trend"
      ? "trendContext"
      : analystType === "sentiment"
        ? "sentimentContext"
        : "synthesisContext";

  const sections = matches.map(
    (m) =>
      `[${m.skill.name} Specialization — ${m.confidence}% match]\n${m.skill[contextKey]}`
  );

  return `\n\n--- DOMAIN SPECIALIZATION ---\n${sections.join("\n\n")}`;
}

/**
 * Get all registered skill IDs.
 */
export function getAvailableSkills(): string[] {
  return SKILL_REGISTRY.map((s) => s.id);
}
