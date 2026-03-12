import { callLLM } from "../llm";
import type { NormalizedItem, TrendAnalysis, SentimentResult } from "../schemas";

// ── Trend Analyst Agent ─────────────────────────────────────────
const TREND_SYSTEM = `You are the Trend Analyst agent of Beei, an AI analytics swarm.
Analyze the provided data and identify the top trends.

Rules:
- Identify 3-7 key trends from the data.
- Each trend must have concrete evidence from the source data.
- Include source URLs for every trend.
- Classify each trend's magnitude: "rising", "stable", or "declining".
- Provide a brief overall summary.
- Do NOT invent any data. Only report what is supported by the sources.
- Include a "thinking" field: 2-3 sentences explaining your reasoning process — how you identified these trends and why you classified them this way.

Respond with JSON matching this schema:
{
  "thinking": "string - your reasoning process",
  "trends": [
    {
      "trend": "string - name of the trend",
      "description": "string - what is happening",
      "evidence": ["string - specific data points"],
      "sourceUrls": ["string - URLs"],
      "magnitude": "rising" | "stable" | "declining"
    }
  ],
  "summary": "string - 2-3 sentence overview"
}`;

export async function runTrendAnalyst(
  items: NormalizedItem[],
  query: string
): Promise<{ analysis: TrendAnalysis; tokenCount: number }> {
  const dataContext = items
    .slice(0, 5)
    .map(
      (item, i) =>
        `[${i + 1}] ${item.title}\n${item.sourceUrl}\n${item.content.slice(0, 300)}`
    )
    .join("\n\n");

  const result = await callLLM({
    systemInstruction: TREND_SYSTEM,
    prompt: `Query: "${query}"\n\n${dataContext}\n\nIdentify trends:`,
    jsonMode: true,
    maxTokens: 1500,
  });

  const parsed = JSON.parse(result.text) as TrendAnalysis;
  return { analysis: parsed, tokenCount: result.tokenCount };
}

// ── Sentiment Analyst Agent ─────────────────────────────────────
const SENTIMENT_SYSTEM = `You are the Sentiment Analyst agent of Beei, an AI analytics swarm.
Analyze the provided data to determine overall sentiment and key quotes.

Rules:
- Classify overall sentiment as "positive", "neutral", "negative", or "mixed".
- Provide distribution percentages that sum to 100.
- Extract 3-6 key quotes that represent different sentiments.
- Each quote must include its source URL.
- Provide a brief summary.
- Do NOT invent quotes. Only use text from the provided data.
- Include a "thinking" field: 2-3 sentences explaining how you determined the sentiment distribution and chose the representative quotes.

Respond with JSON matching this schema:
{
  "thinking": "string - your reasoning process",
  "overall": "positive" | "neutral" | "negative" | "mixed",
  "distribution": { "positive": number, "neutral": number, "negative": number },
  "keyQuotes": [
    {
      "text": "string - the actual quote",
      "sentiment": "positive" | "neutral" | "negative",
      "sourceUrl": "string"
    }
  ],
  "summary": "string - 2-3 sentence overview"
}`;

export async function runSentimentAnalyst(
  items: NormalizedItem[],
  query: string
): Promise<{ analysis: SentimentResult; tokenCount: number }> {
  const dataContext = items
    .slice(0, 5)
    .map(
      (item, i) =>
        `[${i + 1}] ${item.sourceUrl}\n${item.content.slice(0, 300)}`
    )
    .join("\n\n");

  const result = await callLLM({
    systemInstruction: SENTIMENT_SYSTEM,
    prompt: `Query: "${query}"\n\n${dataContext}\n\nAnalyze sentiment:`,
    jsonMode: true,
    maxTokens: 1000,
  });

  const parsed = JSON.parse(result.text) as SentimentResult;
  return { analysis: parsed, tokenCount: result.tokenCount };
}
