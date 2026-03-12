import { z } from "zod";

// ── Commander Agent ─────────────────────────────────────────────
export const CommanderPlanSchema = z.object({
  intent: z.enum([
    "social_analysis",
    "market_research",
    "conversion_audit",
    "competitor_analysis",
    "general",
  ]),
  entities: z.object({
    brands: z.array(z.string()),
    platforms: z.array(z.string()),
    timeframe: z.string(),
    region: z.string().optional(),
    urls: z.array(z.string()).optional(),
  }),
  plan: z.object({
    scouts: z.array(
      z.object({
        type: z.enum(["web", "search", "social", "competitor", "video"]),
        target: z.string(),
        actorId: z.string().optional(),
      })
    ),
    analysts: z.array(z.enum(["trend", "sentiment", "video"])),
  }),
});
export type CommanderPlan = z.infer<typeof CommanderPlanSchema>;

// ── Normalized Item (output of Normalizer) ─────────────────────
export const NormalizedItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  content: z.string(),
  sourceUrl: z.string(),
  sourceType: z.string(),
  author: z.string().optional(),
  publishedAt: z.string().optional(),
  fetchedAt: z.string(),
  metrics: z.record(z.string(), z.number()).optional(),
  rawSnippet: z.string().optional(),
});
export type NormalizedItem = z.infer<typeof NormalizedItemSchema>;

// ── Trend Insight ──────────────────────────────────────────────
export const TrendInsightSchema = z.object({
  trend: z.string(),
  description: z.string(),
  evidence: z.array(z.string()),
  sourceUrls: z.array(z.string()),
  magnitude: z.enum(["rising", "stable", "declining"]),
});
export const TrendAnalysisSchema = z.object({
  thinking: z.string().optional(),
  trends: z.array(TrendInsightSchema).min(1).max(7),
  summary: z.string(),
});
export type TrendAnalysis = z.infer<typeof TrendAnalysisSchema>;

// ── Sentiment Result ───────────────────────────────────────────
export const SentimentResultSchema = z.object({
  thinking: z.string().optional(),
  overall: z.enum(["positive", "neutral", "negative", "mixed"]),
  distribution: z.object({
    positive: z.number(),
    neutral: z.number(),
    negative: z.number(),
  }),
  keyQuotes: z.array(
    z.object({
      text: z.string(),
      sentiment: z.enum(["positive", "neutral", "negative"]),
      sourceUrl: z.string(),
    })
  ),
  summary: z.string(),
});
export type SentimentResult = z.infer<typeof SentimentResultSchema>;

// ── Synthesis Report ───────────────────────────────────────────
export const SynthesisReportSchema = z.object({
  thinking: z.string().optional(),
  executiveSummary: z.array(z.string()).min(3).max(5),
  detailedSections: z.array(
    z.object({
      title: z.string(),
      content: z.string(),
      sources: z.array(z.string()),
    })
  ),
  methodology: z.string(),
});
export type SynthesisReport = z.infer<typeof SynthesisReportSchema>;

// ── Critic Score ───────────────────────────────────────────────
export const CriticInsightSchema = z.object({
  text: z.string(),
  confidenceScore: z.number().min(0).max(100),
  scoreBreakdown: z.object({
    sources: z.number(),
    authority: z.number(),
    recency: z.number(),
    consistency: z.number(),
  }),
  flags: z.array(z.string()),
});
export const CriticReportSchema = z.object({
  thinking: z.string().optional(),
  insights: z.array(CriticInsightSchema),
  overallQuality: z.number().min(0).max(100),
});
export type CriticReport = z.infer<typeof CriticReportSchema>;

// ── Action Plan (Strategy Agent) ───────────────────────────────
export const ActionItemSchema = z.object({
  action: z.string(),
  timeframe: z.enum(["7d", "30d"]),
  priority: z.enum(["high", "medium", "low"]),
  expectedImpact: z.string(),
  effort: z.enum(["low", "medium", "high"]),
  evidenceRef: z.string(),
});
export const ActionPlanSchema = z.object({
  actions: z.array(ActionItemSchema).min(3).max(7),
});
export type ActionPlan = z.infer<typeof ActionPlanSchema>;

// ── Video Metadata (from scraper) ──────────────────────────────
export const VideoMetaSchema = z.object({
  title: z.string(),
  platform: z.enum(["youtube", "tiktok", "facebook", "instagram", "twitter", "unknown"]),
  url: z.string(),
  duration: z.number(),
  views: z.number(),
  likes: z.number(),
  uploadDate: z.string(),
  uploader: z.string(),
  tags: z.array(z.string()),
});
export type VideoMeta = z.infer<typeof VideoMetaSchema>;

// ── Viral Blueprint (Video Analyst output) ─────────────────────
export const HookAnalysisSchema = z.object({
  firstSentence: z.string(),
  hookType: z.enum(["question", "shock", "curiosity", "emotional", "visual", "statement"]),
  hookScore: z.number().min(0).max(100),
});

export const ViralFactorSchema = z.object({
  factor: z.string(),
  evidence: z.string(),
  impactScore: z.number().min(0).max(100),
});

export const ContentBlueprintSchema = z.object({
  structure: z.array(z.string()),
  targetDuration: z.number(),
  keyKeywords: z.array(z.string()),
  recommendedTone: z.string(),
  scriptOutline: z.string(),
});

export const ViralBlueprintSchema = z.object({
  videoMeta: VideoMetaSchema,
  hookAnalysis: HookAnalysisSchema,
  emotionalTriggers: z.array(z.string()),
  pacingAnalysis: z.object({
    wordsPerMinute: z.number(),
    avgSceneDuration: z.number(),
    pacingRating: z.enum(["fast", "medium", "slow"]),
  }),
  viralFactors: z.array(ViralFactorSchema).min(1).max(10),
  contentBlueprint: ContentBlueprintSchema,
});
export type ViralBlueprint = z.infer<typeof ViralBlueprintSchema>;

// ── Job Status ─────────────────────────────────────────────────
export const JobStatusEnum = z.enum([
  "queued",
  "planning",
  "scouting",
  "normalizing",
  "analyzing",
  "synthesizing",
  "reviewing",
  "completed",
  "failed",
  "cancelled",
]);
export type JobStatus = z.infer<typeof JobStatusEnum>;

// ── SSE Event ──────────────────────────────────────────────────
export const AgentEventSchema = z.object({
  jobId: z.string(),
  agent: z.string(),
  status: z.string(),
  detail: z.string(),
  timestamp: z.string(),
});
export type AgentEvent = z.infer<typeof AgentEventSchema>;

// ── Full Job Record ────────────────────────────────────────────
export const JobRecordSchema = z.object({
  id: z.string(),
  userId: z.string().optional(),
  query: z.string(),
  mode: z.string().default("general"),
  status: JobStatusEnum,
  plan: CommanderPlanSchema.optional(),
  results: z
    .object({
      synthesis: SynthesisReportSchema.optional(),
      critic: CriticReportSchema.optional(),
      actions: ActionPlanSchema.optional(),
      trends: TrendAnalysisSchema.optional(),
      sentiment: SentimentResultSchema.optional(),
      viralBlueprint: ViralBlueprintSchema.optional(),
    })
    .optional(),
  tokenUsage: z.number().default(0),
  durationMs: z.number().optional(),
  createdAt: z.string(),
  completedAt: z.string().optional(),
});
export type JobRecord = z.infer<typeof JobRecordSchema>;
