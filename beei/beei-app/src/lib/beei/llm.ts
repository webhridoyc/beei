import { callGemini, MODELS as GEMINI_MODELS } from "./gemini";
import { callOllama, OLLAMA_MODELS, isOllamaAvailable } from "./ollama";
import { callGroq, GROQ_MODELS, isGroqAvailable } from "./groq";
import { callOpenRouter, OPENROUTER_MODELS, isOpenRouterAvailable } from "./openrouter";

export type LLMMode = "local" | "cloud" | "auto";
export type LLMProvider = "groq" | "openrouter" | "gemini" | "ollama";

export interface LLMRequest {
  systemInstruction?: string;
  prompt: string;
  jsonMode?: boolean;
  maxTokens?: number;
  /** Override the default model tier (fast/reasoning/extraction) */
  tier?: "fast" | "reasoning" | "extraction";
}

export interface LLMResponse {
  text: string;
  tokenCount: number;
  provider: LLMProvider;
}

function getMode(): LLMMode {
  return (process.env.LLM_MODE as LLMMode) || "auto";
}

let ollamaChecked = false;
let ollamaUp = false;

async function checkOllama(): Promise<boolean> {
  if (!ollamaChecked) {
    ollamaUp = await isOllamaAvailable();
    ollamaChecked = true;
    setTimeout(() => { ollamaChecked = false; }, 60_000);
  }
  return ollamaUp;
}

/**
 * Cloud provider priority: Groq (fastest) → OpenRouter → Gemini
 * Each is tried in order; if one fails, the next is attempted.
 */
async function callCloudLLM(req: LLMRequest): Promise<LLMResponse> {
  const tier = req.tier ?? "fast";
  const errors: string[] = [];

  // 1. Try Groq (fastest inference, free tier)
  if (await isGroqAvailable()) {
    try {
      const model = GROQ_MODELS[tier] ?? GROQ_MODELS.fast;
      const result = await callGroq({
        model,
        systemInstruction: req.systemInstruction,
        prompt: req.prompt,
        jsonMode: req.jsonMode,
        maxTokens: req.maxTokens,
      });
      return { ...result, provider: "groq" };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(`Groq: ${msg}`);
      console.warn("Groq failed:", msg);
    }
  }

  // 2. Try OpenRouter
  if (await isOpenRouterAvailable()) {
    try {
      const model = OPENROUTER_MODELS[tier] ?? OPENROUTER_MODELS.fast;
      const result = await callOpenRouter({
        model,
        systemInstruction: req.systemInstruction,
        prompt: req.prompt,
        jsonMode: req.jsonMode,
        maxTokens: req.maxTokens,
      });
      return { ...result, provider: "openrouter" };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(`OpenRouter: ${msg}`);
      console.warn("OpenRouter failed:", msg);
    }
  }

  // 3. Try Gemini
  try {
    const model = tier === "reasoning"
      ? GEMINI_MODELS.pro
      : GEMINI_MODELS.fast;
    const result = await callGemini({
      model,
      systemInstruction: req.systemInstruction,
      prompt: req.prompt,
      jsonMode: req.jsonMode,
      maxTokens: req.maxTokens,
    });
    return { ...result, provider: "gemini" };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    errors.push(`Gemini: ${msg}`);
    console.warn("Gemini failed:", msg);
  }

  throw new Error(`All cloud providers failed:\n${errors.join("\n")}`);
}

export async function callLLM(req: LLMRequest): Promise<LLMResponse> {
  const mode = getMode();
  const tier = req.tier ?? "fast";

  if (mode === "local") {
    // Strictly local — Ollama only
    const model = OLLAMA_MODELS[tier] ?? OLLAMA_MODELS.fast;
    const result = await callOllama({
      model,
      systemInstruction: req.systemInstruction,
      prompt: req.prompt,
      jsonMode: req.jsonMode,
      maxTokens: req.maxTokens,
    });
    return { ...result, provider: "ollama" };
  }

  if (mode === "cloud") {
    // Strictly cloud — no Ollama
    return callCloudLLM(req);
  }

  // "auto": try cloud first (fast), fall back to Ollama
  try {
    return await callCloudLLM(req);
  } catch (cloudErr) {
    console.warn("All cloud providers failed, trying Ollama...");
  }

  // Last resort: Ollama
  if (await checkOllama()) {
    const model = OLLAMA_MODELS[tier] ?? OLLAMA_MODELS.fast;
    const result = await callOllama({
      model,
      systemInstruction: req.systemInstruction,
      prompt: req.prompt,
      jsonMode: req.jsonMode,
      maxTokens: req.maxTokens,
    });
    return { ...result, provider: "ollama" };
  }

  throw new Error("No LLM provider available. Check your API keys and Ollama status.");
}

export { GEMINI_MODELS, OLLAMA_MODELS, GROQ_MODELS, OPENROUTER_MODELS };
