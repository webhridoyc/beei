import { callLLM } from "../llm";
import type { SynthesisReport, CriticReport, ActionPlan } from "../schemas";

const SYSTEM_PROMPT = `You are the Strategy Agent of Beei, an AI analytics swarm.
Your job is to generate prioritized, actionable recommendations based on the analysis report.

Rules:
- Generate 3-7 specific actions. No generic advice.
- Each action must reference a specific finding from the report.
- Classify timeframe: "7d" (next 7 days) or "30d" (next 30 days).
- Classify priority: "high", "medium", or "low".
- Classify effort: "low", "medium", or "high".
- Include expected measurable impact.
- Actions should be directly implementable by the user.

Respond with JSON matching this schema:
{
  "actions": [
    {
      "action": "string - specific action to take",
      "timeframe": "7d" | "30d",
      "priority": "high" | "medium" | "low",
      "expectedImpact": "string - measurable expected result",
      "effort": "low" | "medium" | "high",
      "evidenceRef": "string - which finding this is based on"
    }
  ]
}`;

export async function runStrategist(
  report: SynthesisReport,
  critic: CriticReport
): Promise<{ actions: ActionPlan; tokenCount: number }> {
  const reportText = [
    "Executive Summary:",
    ...report.executiveSummary.map((s) => `- ${s}`),
    "",
    ...report.detailedSections.map(
      (s) => `## ${s.title}\n${s.content}`
    ),
  ].join("\n");

  const qualityContext = `Overall report quality score: ${critic.overallQuality}/100.
Key insights with confidence:
${critic.insights
  .map((i) => `- "${i.text}" (confidence: ${i.confidenceScore}/100)${i.flags.length ? ` Flags: ${i.flags.join(", ")}` : ""}`)
  .join("\n")}`;

  const result = await callLLM({
    systemInstruction: SYSTEM_PROMPT,
    prompt: `Report:\n${reportText}\n\nQuality: ${critic.overallQuality}/100\n\nGenerate actions:`,
    jsonMode: true,
    maxTokens: 1500,
  });

  const parsed = JSON.parse(result.text) as ActionPlan;
  return { actions: parsed, tokenCount: result.tokenCount };
}
