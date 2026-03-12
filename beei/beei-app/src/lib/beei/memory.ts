/**
 * Agent Memory Module
 *
 * Provides conversation context to the agent brain so that follow-up
 * queries can reference prior results.  The memory is built from the
 * most recent messages in the current conversation and compressed into
 * a text block that fits within LLM context limits.
 */

export interface MemoryTurn {
  role: "user" | "assistant";
  query: string;
  /** Compressed summary of the assistant's analysis results */
  resultSummary?: string;
}

export interface ConversationMemory {
  /** Last N turns of the conversation */
  turns: MemoryTurn[];
  /** The compressed context string ready to inject into prompts */
  contextBlock: string;
  /** Number of tokens (approximate) used by the context block */
  estimatedTokens: number;
}

const MAX_TURNS = 5;
const MAX_CONTEXT_CHARS = 3000; // ~750 tokens

/**
 * Build a conversation context block from prior messages.
 * This is injected into Commander + Analyst system prompts so agents
 * can understand follow-up queries like "now compare that with Nike".
 */
export function buildConversationMemory(
  turns: MemoryTurn[]
): ConversationMemory {
  if (!turns || turns.length === 0) {
    return { turns: [], contextBlock: "", estimatedTokens: 0 };
  }

  // Take last N turns (most recent context matters most)
  const recentTurns = turns.slice(-MAX_TURNS);

  const lines: string[] = [];
  for (const turn of recentTurns) {
    if (turn.role === "user") {
      lines.push(`User: ${turn.query}`);
    } else {
      const summary = turn.resultSummary
        ? turn.resultSummary.slice(0, 500)
        : "(analysis completed)";
      lines.push(`Beei: ${summary}`);
    }
  }

  let contextBlock = lines.join("\n");
  if (contextBlock.length > MAX_CONTEXT_CHARS) {
    contextBlock = contextBlock.slice(-MAX_CONTEXT_CHARS);
    // Trim to nearest newline to avoid cutting mid-sentence
    const idx = contextBlock.indexOf("\n");
    if (idx > 0) contextBlock = contextBlock.slice(idx + 1);
  }

  return {
    turns: recentTurns,
    contextBlock,
    estimatedTokens: Math.ceil(contextBlock.length / 4),
  };
}

/**
 * Compress engine results into a brief summary for memory.
 * This lets future turns reference what was found without
 * needing the full report in context.
 */
export function compressResultsForMemory(results: {
  plan?: { intent: string };
  trends?: { summary: string; trends: { trend: string; magnitude: string }[] };
  sentiment?: { overall: string; summary: string };
  synthesis?: { executiveSummary: string[] };
  critic?: { overallQuality: number };
  actions?: { actions: { action: string }[] };
}): string {
  const parts: string[] = [];

  if (results.plan) {
    parts.push(`Intent: ${results.plan.intent}`);
  }

  if (results.synthesis?.executiveSummary) {
    parts.push(
      `Key Findings:\n${results.synthesis.executiveSummary
        .slice(0, 3)
        .map((s) => `- ${s}`)
        .join("\n")}`
    );
  }

  if (results.trends) {
    parts.push(
      `Trends: ${results.trends.trends
        .slice(0, 3)
        .map((t) => `${t.trend} (${t.magnitude})`)
        .join(", ")}`
    );
  }

  if (results.sentiment) {
    parts.push(`Sentiment: ${results.sentiment.overall} — ${results.sentiment.summary.slice(0, 100)}`);
  }

  if (results.critic) {
    parts.push(`Quality: ${results.critic.overallQuality}/100`);
  }

  if (results.actions?.actions) {
    parts.push(
      `Top Actions: ${results.actions.actions
        .slice(0, 2)
        .map((a) => a.action)
        .join("; ")}`
    );
  }

  return parts.join("\n").slice(0, 600);
}
