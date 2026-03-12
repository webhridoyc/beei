const OPENROUTER_API_BASE = "https://openrouter.ai/api/v1";

function getApiKey(): string {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) throw new Error("OPENROUTER_API_KEY is not set");
  return key;
}

export interface OpenRouterRequest {
  model: string;
  systemInstruction?: string;
  prompt: string;
  jsonMode?: boolean;
  maxTokens?: number;
}

export interface OpenRouterResponse {
  text: string;
  tokenCount: number;
}

export const OPENROUTER_MODELS = {
  fast: "meta-llama/llama-3.3-70b-instruct",
  reasoning: "google/gemini-2.0-flash-001",
  extraction: "meta-llama/llama-3.3-70b-instruct",
} as const;

export async function callOpenRouter(req: OpenRouterRequest): Promise<OpenRouterResponse> {
  const { model, systemInstruction, prompt, jsonMode, maxTokens } = req;
  const apiKey = getApiKey();

  const messages: { role: string; content: string }[] = [];
  if (systemInstruction) {
    messages.push({ role: "system", content: systemInstruction });
  }

  let userPrompt = prompt;
  if (jsonMode) {
    userPrompt += "\n\nIMPORTANT: You MUST respond with valid JSON only. No markdown, no explanation, no code fences.";
  }
  messages.push({ role: "user", content: userPrompt });

  const body: Record<string, unknown> = {
    model,
    messages,
    max_tokens: maxTokens ?? 4096,
    temperature: 0.3,
  };

  const res = await fetch(`${OPENROUTER_API_BASE}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
      "HTTP-Referer": "https://beei.app",
      "X-Title": "Beei Analytics",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(60000),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`OpenRouter API error (${res.status}): ${err}`);
  }

  const data = await res.json();
  const text = data.choices?.[0]?.message?.content ?? "";
  const tokenCount =
    (data.usage?.prompt_tokens ?? 0) + (data.usage?.completion_tokens ?? 0);

  return { text, tokenCount };
}

export async function isOpenRouterAvailable(): Promise<boolean> {
  return !!process.env.OPENROUTER_API_KEY;
}
