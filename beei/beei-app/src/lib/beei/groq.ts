const GROQ_API_BASE = "https://api.groq.com/openai/v1";

function getApiKey(): string {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new Error("GROQ_API_KEY is not set");
  return key;
}

export interface GroqRequest {
  model: string;
  systemInstruction?: string;
  prompt: string;
  jsonMode?: boolean;
  maxTokens?: number;
}

export interface GroqResponse {
  text: string;
  tokenCount: number;
}

export const GROQ_MODELS = {
  fast: "llama-3.3-70b-versatile",
  reasoning: "llama-3.3-70b-versatile",
  extraction: "llama-3.3-70b-versatile",
} as const;

export async function callGroq(req: GroqRequest): Promise<GroqResponse> {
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

  if (jsonMode) {
    body.response_format = { type: "json_object" };
  }

  const res = await fetch(`${GROQ_API_BASE}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(30000),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Groq API error (${res.status}): ${err}`);
  }

  const data = await res.json();
  const text = data.choices?.[0]?.message?.content ?? "";
  const tokenCount =
    (data.usage?.prompt_tokens ?? 0) + (data.usage?.completion_tokens ?? 0);

  return { text, tokenCount };
}

export async function isGroqAvailable(): Promise<boolean> {
  return !!process.env.GROQ_API_KEY;
}
