# Beei — Agent Architecture v2 (Post-Research Update)

> Updated: March 2026
> Key Change: Hybrid scraping (open-source first) + Local LLM option + Video analysis

---

## Updated 5-Layer Architecture

```
┌─────────────────────────────────────────────────────┐
│  Layer 1: USER INPUT                                │
│  Text prompt / URL (website, video, social) / File  │
└──────────────────────┬──────────────────────────────┘
                       │
┌──────────────────────▼──────────────────────────────┐
│  Layer 2: COMMANDER AGENT (Brain)                   │
│  ─ Parse intent + detect URL type                   │
│  ─ Route to correct scraping pipeline               │
│  ─ Plan scout deployment + budget                   │
│  Model: Gemini Flash or Ollama (local)              │
└──────────────────────┬──────────────────────────────┘
                       │
┌──────────────────────▼──────────────────────────────┐
│  Layer 3: SCOUT SWARM (Senses)                      │
│                                                     │
│  ┌─────────────┐  ┌─────────────┐  ┌────────────┐  │
│  │ Web Scout   │  │ Video Scout │  │ Social     │  │
│  │ Crawl4AI    │  │ yt-dlp      │  │ Scout      │  │
│  │ Jina Reader │  │ Whisper     │  │ Crawlee    │  │
│  │ Firecrawl   │  │ Crawlee     │  │ Tweepy     │  │
│  └─────────────┘  └─────────────┘  └────────────┘  │
│                                                     │
│  ┌─────────────┐  ┌─────────────┐  ┌────────────┐  │
│  │ Search Scout│  │ E-commerce  │  │ Apify      │  │
│  │ SearXNG     │  │ Scout       │  │ (Fallback) │  │
│  │ DuckDuckGo  │  │ Scrapy      │  │ Optional   │  │
│  └─────────────┘  └─────────────┘  └────────────┘  │
└──────────────────────┬──────────────────────────────┘
                       │
┌──────────────────────▼──────────────────────────────┐
│  Layer 4: ANALYSIS PIPELINE                         │
│                                                     │
│  Normalizer ─► Trend Analyst ─► Sentiment Analyst   │
│                    │                   │             │
│                    ▼                   ▼             │
│              Synthesizer ─► Critic ─► Strategist    │
│                                                     │
│  + NEW: Video Analyst (hook, pacing, viral factors) │
│  + NEW: Content Blueprint Generator                 │
│  Model: Gemini Flash OR Ollama (local)              │
└──────────────────────┬──────────────────────────────┘
                       │
┌──────────────────────▼──────────────────────────────┐
│  Layer 5: OUTPUT                                    │
│  ─ Executive summary + detailed report              │
│  ─ Confidence scores (0-100)                        │
│  ─ Action plan (7d / 30d)                           │
│  ─ Viral Blueprint (for video analysis)             │
│  ─ Content recreation guide                         │
└─────────────────────────────────────────────────────┘
```

---

## URL Detection & Routing Table

When user provides a link, Commander auto-detects platform:

```
URL Pattern                    → Pipeline
youtube.com/watch?v=           → Video Scout (yt-dlp + transcript)
youtu.be/                      → Video Scout (yt-dlp + transcript)
facebook.com/*/videos/         → Video Scout (Crawlee + Whisper)
instagram.com/p/               → Social Scout (Crawlee stealth)
instagram.com/reel/            → Video Scout (Crawlee + metadata)
tiktok.com/@*/video/           → Video Scout (Crawlee + metadata)
twitter.com/*/status/          → Social Scout (Crawlee or Tweepy)
x.com/*/status/                → Social Scout (Crawlee or Tweepy)
amazon.com/dp/                 → E-commerce Scout (Scrapy)
*.com (general)                → Web Scout (Crawl4AI)
[no URL, text only]            → Search Scout (SearXNG) → Web Scout
```

---

## LLM Strategy: Dual-Mode

### Cloud Mode (Default for now)
- Model: Gemini 2.0 Flash (fast, 15 RPM free tier)
- Cost: Free tier = 1M tokens/day
- When: Quick analyses, low volume, getting started

### Local Mode (Future / Power users)
- Host: Ollama (`http://localhost:11434/api`)
- Models: Llama 3 (reasoning), Mistral (extraction), Qwen (multilingual)
- Cost: $0 (runs on user's hardware)
- When: Unlimited usage, offline mode, privacy-sensitive data
- API: REST compatible, JSON mode supported

### Switching Logic
```typescript
const LLM_MODE = process.env.LLM_MODE || "cloud"; // "cloud" | "local"

if (LLM_MODE === "local") {
  // Use Ollama at localhost:11434
  callOllama({ model: "llama3", prompt, format: "json" });
} else {
  // Use Gemini API
  callGemini({ model: "gemini-2.0-flash", prompt, jsonMode: true });
}
```

---

## New Agent: Video Analyst

**Purpose**: When user sends a video URL, extract virality insights

**Input**: Video metadata + transcript + comment data  
**Output**: Viral Blueprint

### Viral Blueprint Schema
```json
{
  "videoMeta": {
    "title": "string",
    "views": "number",
    "likes": "number",
    "duration": "number",
    "platform": "youtube|tiktok|facebook|instagram",
    "uploadDate": "string"
  },
  "hookAnalysis": {
    "firstSentence": "string",
    "hookType": "question|shock|curiosity|emotional|visual",
    "hookScore": "number 0-100"
  },
  "emotionalTriggers": ["awe", "humor", "anger", "inspiration"],
  "pacingAnalysis": {
    "wordsPerMinute": "number",
    "avgSceneDuration": "number (seconds)",
    "pacingRating": "fast|medium|slow"
  },
  "viralFactors": [
    {
      "factor": "string",
      "evidence": "string",
      "impactScore": "number 0-100"
    }
  ],
  "contentBlueprint": {
    "structure": ["Hook", "Value Point 1", "Value Point 2", "CTA"],
    "targetDuration": "number (seconds)",
    "keyKeywords": ["string"],
    "recommendedTone": "string",
    "scriptOutline": "string"
  }
}
```

---

## Dependency Changes

### Remove (from required)
- `APIFY_TOKEN` → now optional fallback

### Add (Python microservice or Node packages)
- `crawl4ai` — primary web scraper
- `scrapegraphai` — prompt-based smart scraper  
- `yt-dlp` — video metadata + download
- `youtube-transcript-api` — YouTube transcripts
- `searxng` — self-hosted search (Docker)
- `ollama` — local LLM (optional)

### Keep
- `@supabase/supabase-js` — database
- `zod` — schema validation
- `Gemini API` — cloud LLM (default)
