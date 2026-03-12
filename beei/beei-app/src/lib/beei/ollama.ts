const OLLAMA_BASE = process.env.OLLAMA_URL || "http://localhost:11434";

export interface OllamaRequest {
  model: string;
  systemInstruction?: string;
  prompt: string;
  jsonMode?: boolean;
  maxTokens?: number;
}

export interface OllamaResponse {
  text: string;
  tokenCount: number;
}

export const OLLAMA_MODELS = {
  fast: "gemma3:4b",
  reasoning: "gemma3:4b",
  extraction: "gemma3:4b",
  multilingual: "gemma3:4b",
} as const;

export async function callOllama(req: OllamaRequest): Promise<OllamaResponse> {
  const { model, systemInstruction, prompt, jsonMode, maxTokens } = req;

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
    stream: false,
    options: {
      num_predict: maxTokens ?? 4096,
      temperature: 0.3,
    },
  };

  if (jsonMode) {
    body.format = "json";
  }

  const res = await fetch(`${OLLAMA_BASE}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Ollama API error (${res.status}): ${err}`);
  }

  const data = await res.json();

  const text = data.message?.content ?? "";
  const promptTokens = data.prompt_eval_count ?? 0;
  const completionTokens = data.eval_count ?? 0;

  return {
    text,
    tokenCount: promptTokens + completionTokens,
  };
}

export async function isOllamaAvailable(): Promise<boolean> {
  try {
    const res = await fetch(`${OLLAMA_BASE}/api/tags`, {
      signal: AbortSignal.timeout(3000),
    });
    return res.ok;
  } catch {
    return false;
  }
}
