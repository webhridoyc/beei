const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta";

function getApiKey(): string {
  const key = process.env.GOOGLE_GENAI_API_KEY;
  if (!key) throw new Error("GOOGLE_GENAI_API_KEY is not set");
  return key;
}

interface GeminiRequest {
  model: string;
  systemInstruction?: string;
  prompt: string;
  jsonMode?: boolean;
  maxTokens?: number;
}

interface GeminiResponse {
  text: string;
  tokenCount: number;
}

export async function callGemini(req: GeminiRequest): Promise<GeminiResponse> {
  const { model, systemInstruction, prompt, jsonMode, maxTokens } = req;
  const apiKey = getApiKey();
  const url = `${GEMINI_API_BASE}/models/${model}:generateContent?key=${apiKey}`;

  const body: Record<string, unknown> = {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: {
      maxOutputTokens: maxTokens ?? 4096,
      temperature: 0.3,
      ...(jsonMode
        ? { responseMimeType: "application/json" }
        : {}),
    },
  };

  if (systemInstruction) {
    body.systemInstruction = {
      parts: [{ text: systemInstruction }],
    };
  }

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Gemini API error (${res.status}): ${err}`);
  }

  const data = await res.json();
  const text =
    data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
  const tokenCount =
    (data.usageMetadata?.promptTokenCount ?? 0) +
    (data.usageMetadata?.candidatesTokenCount ?? 0);

  return { text, tokenCount };
}

export const MODELS = {
  fast: "gemini-2.0-flash",
  lite: "gemini-2.0-flash-lite",
  pro: "gemini-2.5-pro-preview-06-05",
} as const;
