# Beei — Local Development Setup

## Prerequisites

1. **Node.js 18+** — for Next.js frontend + API
2. **Python 3.11+** — for scraper microservice
3. **Ollama** — for local LLM (download from https://ollama.com)

---

## Step 1: Install Ollama + Pull Model

```bash
# Install Ollama from https://ollama.com
# Then pull a model:
ollama pull llama3
```

Verify it's running: `curl http://localhost:11434/api/tags`

---

## Step 2: Start Python Scraper Service

```bash
cd scraper

# Create virtual environment
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate   # Mac/Linux

# Install dependencies
pip install -r requirements.txt

# Start the scraper
python run.py
```

Scraper runs at: `http://localhost:8000`
Health check: `http://localhost:8000/health`

---

## Step 3: Start Next.js App

```bash
# From beei-app root
npm install
npm run dev
```

App runs at: `http://localhost:3000`

---

## Architecture

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────┐
│  Next.js App    │────▶│  Python Scraper   │     │   Ollama    │
│  localhost:3000 │     │  localhost:8000   │     │   :11434    │
│                 │     │                  │     │             │
│  - Frontend UI  │     │  - Crawl4AI      │     │  - llama3   │
│  - API routes   │     │  - DuckDuckGo    │     │  - mistral  │
│  - Agent logic  │────▶│  - yt-dlp        │     │             │
│  - LLM calls    │────▶│  - Whisper       │     │             │
│                 │     └──────────────────┘     └─────────────┘
│  callLLM() ────────────────────────────────────▶ Ollama API
└─────────────────┘

LLM_MODE=local  → Ollama only
LLM_MODE=cloud  → Gemini only  
LLM_MODE=auto   → Ollama → Gemini fallback
```

---

## Environment Variables (.env.local)

| Variable | Default | Description |
|----------|---------|-------------|
| `LLM_MODE` | `local` | LLM provider: local/cloud/auto |
| `OLLAMA_URL` | `http://localhost:11434` | Ollama API endpoint |
| `SCRAPER_URL` | `http://localhost:8000` | Python scraper service |
| `GOOGLE_GENAI_API_KEY` | (empty) | Gemini API key (optional) |
| `SEARXNG_URL` | `http://localhost:8888` | SearXNG search (optional) |

---

## Agent Pipeline

```
User Query
    │
    ▼
Commander Agent (parse intent, detect URLs, plan scouts)
    │
    ▼
Scout Swarm (parallel)
  ├── Search Scout  → DuckDuckGo / SearXNG
  ├── Web Scout     → Crawl4AI / BeautifulSoup
  ├── Social Scout  → Search + scrape social platforms
  ├── Video Scout   → yt-dlp + transcript + comments
  └── Competitor Scout → Crawl4AI deep crawl
    │
    ▼
Normalizer (deduplicate, clean, standardize)
    │
    ▼
Analysts (parallel)
  ├── Trend Analyst     → identify patterns
  ├── Sentiment Analyst → analyze tone/opinion
  └── Video Analyst     → viral factors + content blueprint
    │
    ▼
Synthesizer → merge into executive report
    │
    ▼
Critic → verify claims, score confidence 0-100
    │
    ▼
Strategist → 3-7 prioritized action recommendations
```
