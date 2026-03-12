# Beei — Tool Comparison Matrix

> All tools researched for Beei's universal scraping + analytics pipeline
> March 2026

---

## Web Scraping Tools

| Tool | Type | License | Cost | Language | Best For | LLM-Ready |
|------|------|---------|------|----------|----------|-----------|
| **Crawl4AI** | Open-source | Apache 2.0 | Free (self-hosted) | Python | AI/RAG data, clean markdown | ✅ Yes |
| **ScrapeGraphAI** | Open-source | MIT | Free (self-hosted) | Python | Prompt-based extraction, unknown layouts | ✅ Yes |
| **Crawlee** | Open-source | Apache 2.0 | Free (self-hosted) | Node.js/Python | Anti-bot bypass, JS-heavy sites | Needs conversion |
| **Scrapy** | Open-source | BSD | Free (self-hosted) | Python | Massive scale (millions of pages) | Needs conversion |
| **Firecrawl** | Open-source | AGPL | Free (self-hosted) | TypeScript | Full domain crawl, AI agents | ✅ Yes |
| **Jina Reader** | API | Free tier | Free (limited) | API call | Quick single-page reads | ✅ Yes |
| **Apify** | Hosted SaaS | Proprietary | $5+/mo | Node.js | Pre-built actors, convenience | Depends on actor |
| **Lobstr.io** | Hosted SaaS | Proprietary | Free 10k credits | Web UI | Google Maps, social media | No |
| **Octoparse** | Desktop app | Proprietary | Free (local) | GUI | No-code visual scraping | No |
| **Thunderbit** | Chrome ext | Proprietary | Free (6-10 pages) | Browser | Quick ad-hoc to spreadsheet | No |

### Decision: **Crawl4AI** (primary) + **Crawlee** (social/JS) + **ScrapeGraphAI** (smart fallback)

---

## Video/Media Tools

| Tool | Platform | What It Extracts | Cost |
|------|----------|-----------------|------|
| **yt-dlp** | YouTube, many others | Metadata, thumbnails, subtitles, audio | Free |
| **youtube-transcript-api** | YouTube | Full transcript text | Free |
| **Whisper** (OpenAI) | Any audio/video | Speech-to-text transcription | Free (local) |
| **Crawlee + Playwright** | Facebook, Instagram, TikTok | Video metadata, comments | Free |

### Decision: **yt-dlp** (YouTube) + **Crawlee** (social platforms) + **Whisper** (audio fallback)

---

## Search Tools (Finding URLs from prompts)

| Tool | Type | Cost | How |
|------|------|------|-----|
| **SearXNG** | Self-hosted meta-search | Free | Docker container, aggregates Google/Bing/DuckDuckGo |
| **DuckDuckGo API** | API | Free | `duckduckgo-search` Python package |
| **Tavily** | AI search API | Free tier (1000/mo) | Optimized for AI agent consumption |
| **Google Custom Search** | API | $5/1000 queries | Official but expensive |

### Decision: **SearXNG** (primary, unlimited) + **DuckDuckGo** (quick fallback)

---

## LLM Options

| Tool | Type | Cost | Best Model | JSON Mode | Speed |
|------|------|------|------------|-----------|-------|
| **Gemini 2.0 Flash** | Cloud API | Free (15 RPM) | gemini-2.0-flash | ✅ | Fast |
| **Gemini 2.5 Pro** | Cloud API | Free (limited) | gemini-2.5-pro | ✅ | Slow |
| **Ollama** | Local host | Free (hardware) | Llama 3 / Mistral | ✅ | Depends on GPU |
| **LM Studio** | Local host | Free | Any GGUF model | ✅ | Depends on GPU |

### Decision: **Gemini Flash** (cloud default) + **Ollama** (local mode, future)

---

## Agent Frameworks

| Tool | Language | Best For | Complexity |
|------|----------|----------|------------|
| **Custom (current)** | TypeScript | Full control, Next.js native | Medium |
| **LangGraph** | Python/JS | Complex agent loops, state machines | High |
| **CrewAI** | Python | Multi-agent collaboration | Medium |
| **Google Genkit** | TypeScript | Gemini-native, streaming | Medium |

### Decision: **Custom TypeScript** (current, keep) — consider **Genkit** for v2 streaming

---

## Data/Analytics

| Tool | Purpose | Cost |
|------|---------|------|
| **Pandas** | Data manipulation, tables, stats | Free (Python) |
| **Supabase** | PostgreSQL + Auth + Realtime | Free tier |
| **pgvector** | Vector embeddings for semantic search | Free (Supabase extension) |
| **Redis** | Job queue, caching | Free (self-hosted) |

### Decision: **Supabase** (database) + add **Pandas** via Python microservice for heavy analytics
