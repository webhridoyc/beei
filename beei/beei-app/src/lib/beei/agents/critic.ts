import { callLLM } from "../llm";
import type { NormalizedItem, SynthesisReport, CriticReport } from "../schemas";

const SYSTEM_PROMPT = `You are the Critic/QA Agent of Beei, an AI analytics swarm.
Your job is to review the synthesized report against raw source data and score each insight.

Rules:
- Extract each major claim/insight from the synthesis report.
- For each insight, score it 0-100 based on:
  - sources (0-30): how many sources support this claim
  - authority (0-25): quality/authority of sources
  - recency (0-25): how recent the data is
  - consistency (0-20): whether sources agree or contradict
- Flag any claim that lacks evidence or seems fabricated.
- Overall quality is the average of all insight scores.
- Be strict: if a claim has no source, give sources score = 0.
- Include a "thinking" field: 2-3 sentences explaining your evaluation methodology and any concerns about data quality.

Respond with JSON matching this schema:
{
  "thinking": "string - your evaluation reasoning",
  "insights": [
    {
      "text": "string - the claim being evaluated",
      "confidenceScore": number 0-100,
      "scoreBreakdown": { "sources": number, "authority": number, "recency": number, "consistency": number },
      "flags": ["string - any warnings"]
    }
  ],
  "overallQuality": number 0-100
}`;

export async function runCritic(
  report: SynthesisReport,
  items: NormalizedItem[]
): Promise<{ critic: CriticReport; tokenCount: number }> {
  const reportText = [
    "Executive Summary:",
    ...report.executiveSummary.map((s) => `- ${s}`),
    "",
    ...report.detailedSections.map(
      (s) => `## ${s.title}\n${s.content}\nSources: ${s.sources.join(", ")}`
    ),
  ].join("\n");

  const sourceList = items
    .slice(0, 5)
    .map(
      (item) =>
        `${item.sourceUrl} | ${item.title} | ${item.content.slice(0, 100)}`
    )
    .join("\n");

  const result = await callLLM({
    systemInstruction: SYSTEM_PROMPT,
    prompt: `Report:\n${reportText}\n\nSources (${items.length}):\n${sourceList}\n\nScore:`,
    jsonMode: true,
    maxTokens: 1500,
  });

  const parsed = JSON.parse(result.text) as CriticReport;
  return { critic: parsed, tokenCount: result.tokenCount };
}
