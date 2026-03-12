# Beei — Implementation Roadmap v2

> Post-research update incorporating open-source scraping stack
> Replaces Apify-only dependency with hybrid self-hosted approach

---

## Phase 1: Current State (DONE)
- [x] Next.js 16 project scaffolded
- [x] 7-agent pipeline built (Commander → Scouts → Normalizer → Analysts → Synthesizer → Critic → Strategist)
- [x] API routes (analyze, jobs, SSE stream, cancel)
- [x] Frontend UI (BeeiShell, ActivityFeed, ReportView, HistoryPanel)
- [x] Gemini API integration
- [x] Apify client (now becomes fallback)
- [x] In-memory job store
- [x] Build compiles clean

## Phase 2: Open-Source Scraping Migration (NEXT)
- [ ] Install Crawl4AI and set up as primary web scraper
- [ ] Add ScrapeGraphAI for prompt-based smart extraction
- [ ] Add Crawlee for social media / JS-heavy platforms
- [ ] Create scraper router: URL → correct scraping tool
- [ ] Demote Apify to optional fallback
- [ ] Add SearXNG Docker container for free search
- [ ] Update Scout agents to use new scraper stack

## Phase 3: Video Analysis Pipeline
- [ ] Add yt-dlp integration for YouTube metadata + transcript
- [ ] Add youtube-transcript-api for subtitle extraction
- [ ] Add Whisper (local) for audio-to-text fallback
- [ ] Build Video Scout agent (platform detection → extraction)
- [ ] Build Video Analyst agent (hook, pacing, viral factors)
- [ ] Build Content Blueprint generator (recreation guide)
- [ ] Add Viral Blueprint schema to Zod schemas

## Phase 4: Local LLM Support (Ollama)
- [ ] Add Ollama client (`http://localhost:11434/api`)
- [ ] Add LLM_MODE env var toggle (cloud/local)
- [ ] Test all agent prompts with Llama 3 / Mistral
- [ ] Add structured JSON output via Ollama format parameter
- [ ] Ensure graceful fallback: Ollama unavailable → Gemini

## Phase 5: Search Independence
- [ ] Deploy SearXNG via Docker (self-hosted meta-search)
- [ ] Replace Google Search dependency in Search Scout
- [ ] Add DuckDuckGo as secondary search fallback
- [ ] Test search quality across different query types

## Phase 6: Enhanced Analytics
- [ ] Add Python microservice for heavy data analytics (Pandas)
- [ ] Add comparison/benchmarking capabilities
- [ ] Add chart/visualization generation
- [ ] Add export: PDF reports with charts

## Phase 7: Production Hardening
- [ ] Supabase database integration (replace in-memory store)
- [ ] User authentication (Supabase Auth)
- [ ] Rate limiting + usage quotas
- [ ] Error handling + retry policies
- [ ] Deploy to Vercel + Docker for scrapers

---

## Architecture Decision Records

### ADR-001: Crawl4AI over Apify as primary scraper
- **Context**: Apify free tier too limited for unlimited user queries
- **Decision**: Use Crawl4AI (self-hosted) as primary, Apify as fallback
- **Consequence**: Need Python runtime alongside Node.js (or use Crawl4AI's Docker API)

### ADR-002: ScrapeGraphAI for unknown site layouts
- **Context**: Can't pre-build scrapers for every possible website
- **Decision**: Use ScrapeGraphAI's LLM-powered extraction for unfamiliar pages
- **Consequence**: Slower than Crawl4AI but handles anything; use as smart fallback

### ADR-003: Ollama for zero-cost LLM inference
- **Context**: Gemini API has rate limits; power users need unlimited
- **Decision**: Support both cloud (Gemini) and local (Ollama) LLM modes
- **Consequence**: Need to test all prompts against local models; may need prompt tuning

### ADR-004: Video analysis as first-class feature
- **Context**: Users want to analyze viral videos and create similar content
- **Decision**: Dedicated Video Scout + Video Analyst pipeline
- **Consequence**: New agent type, new schemas, dependency on yt-dlp and Whisper

### ADR-005: SearXNG over Google Search API
- **Context**: Google Custom Search costs $5/1000 queries
- **Decision**: Self-host SearXNG for unlimited, free meta-search
- **Consequence**: Need Docker deployment; results quality slightly lower but sufficient
