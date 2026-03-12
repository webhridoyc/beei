import { callLLM } from "../llm";
import type {
  NormalizedItem,
  TrendAnalysis,
  SentimentResult,
  SynthesisReport,
} from "../schemas";

const SYSTEM_PROMPT = `You are the Synthesizer Agent of Beei, an AI analytics swarm.
Your job is to merge outputs from multiple analyst agents into a single, coherent executive report.

Rules:
- Create an executive summary of 3-5 bullet points. Each bullet ≤25 words.
- Create 2-4 detailed sections, each with a title, in-depth content, and source citations.
- Include a brief methodology section explaining how data was gathered.
- Resolve any contradictions by noting both perspectives.
- Cite sources inline using [Source: title](url) format.
- Do NOT invent data or statistics not present in the inputs.
- Include a "thinking" field: 2-3 sentences explaining how you merged the analyst outputs and resolved any conflicts.

Respond with JSON matching this schema:
{
  "thinking": "string - your reasoning process",
  "executiveSummary": ["string bullet 1", "string bullet 2", ...],
  "detailedSections": [
    {
      "title": "string",
      "content": "string - markdown content with citations",
      "sources": ["url1", "url2"]
    }
  ],
  "methodology": "string - how the data was collected and analyzed"
}`;

export async function runSynthesizer(
  items: NormalizedItem[],
  trends: TrendAnalysis | undefined,
  sentiment: SentimentResult | undefined,
  query: string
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
      `## Sentiment Analysis\nOverall: ${sentiment.overall}\nDistribution: +${sentiment.distribution.positive}% / ~${sentiment.distribution.neutral}% / -${sentiment.distribution.negative}%\n${sentiment.summary}\n\nKey Quotes:\n${sentiment.keyQuotes
        .map((q) => `- "${q.text}" (${q.sentiment}) [${q.sourceUrl}]`)
        .join("\n")}`
    );
  }

  const sourceSummary = items
    .slice(0, 5)
    .map((item) => `- ${item.title}: ${item.content.slice(0, 150)} [${item.sourceUrl}]`)
    .join("\n");

  const prompt = `Query: "${query}"

${parts.join("\n\n")}

Sources (${items.length} total):
${sourceSummary}

Synthesize:`;

  const result = await callLLM({
    systemInstruction: SYSTEM_PROMPT,
    prompt,
    jsonMode: true,
    maxTokens: 2000,
  });

  const parsed = JSON.parse(result.text) as SynthesisReport;
  return { report: parsed, tokenCount: result.tokenCount };
}
