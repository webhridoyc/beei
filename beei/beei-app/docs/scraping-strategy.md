# Beei — Scraping Strategy: Open-Source & Unlimited

> Research Date: March 2026
> Decision: Replace Apify-only dependency with hybrid open-source scraping stack

---

## Problem with Apify-Only

- Free tier: $5/month credit (~300 runs) — **not enough** for unlimited user queries
- Compute unit pricing makes scale expensive fast
- Dependency on hosted platform = single point of failure
- No control over rate limits, actor availability, or downtime

---

## New Strategy: Self-Hosted Open-Source Scrapers

### Primary Engine — Crawl4AI
- **Role**: Default scraper for ALL web content
- **Why**: AI-native, outputs clean Markdown ready for LLMs, handles JS rendering
- **License**: Apache 2.0 (fully free)
- **Capabilities**: Website crawling, content extraction, structured JSON output
- **Install**: `pip install crawl4ai` or Docker
- **GitHub**: https://github.com/unclecode/crawl4ai

### Universal Adapter — ScrapeGraphAI
- **Role**: Prompt-based "smart" scraper for complex/unknown sites
- **Why**: Uses LLM graph logic — you describe WHAT you want, it figures out HOW
- **Capabilities**: Any site type via natural language prompts, handles layout changes
- **Install**: `pip install scrapegraphai`
- **Best For**: When Crawl4AI can't handle a specific layout or the data structure is unusual

### Browser Automation — Crawlee (Node.js)
- **Role**: Heavy JS sites, login-required pages, anti-bot bypass
- **Why**: Built by Apify team, open-source, best at mimicking human behavior
- **Capabilities**: Playwright/Puppeteer integration, stealth mode, session management
- **Install**: `npm install crawlee`
- **Best For**: Social media platforms with aggressive bot detection

### Scale Engine — Scrapy (Python)
- **Role**: Massive-scale crawling (millions of pages)
- **Why**: Industry standard, async, middleware system for proxies/rotation
- **Install**: `pip install scrapy`
- **Best For**: E-commerce price monitoring, large dataset collection

### Instant Reader — Jina Reader
- **Role**: Quick single-page content extraction
- **How**: Prepend `r.jina.ai/` to any URL — returns clean text/markdown
- **Cost**: Free API tier available
- **Best For**: Quick ad-hoc reads, news articles, blog posts

---

## Specialized Scrapers by Platform

| Platform | Tool | Method |
|----------|------|--------|
| YouTube | `yt-dlp` + `youtube-transcript-api` | Metadata + transcript extraction |
| Facebook Video | Crawl4AI + Playwright | Render JS, extract metadata |
| Instagram | Crawlee (stealth mode) | Profile, posts, comments, engagement |
| TikTok | Crawlee + custom selectors | Video metadata, hashtags, views |
| Twitter/X | Crawlee or `tweepy` (official API) | Tweets, engagement, threads |
| Google Search | SearXNG (self-hosted) | SERP results without API key |
| Google Maps | Custom Scrapy spider | Business data, reviews, contacts |
| Amazon/E-commerce | Scrapy + proxies | Products, prices, reviews |
| News/Blogs | Jina Reader or Crawl4AI | Clean markdown extraction |

---

## Video Analysis Pipeline (YouTube, Facebook, TikTok)

When user sends a video link:

```
1. DETECT: Identify platform from URL pattern
2. METADATA: Extract title, views, likes, duration, tags, upload date
   - YouTube: yt-dlp --dump-json {url}
   - Others: Crawl4AI with Playwright rendering
3. TRANSCRIPT: Get speech-to-text
   - YouTube: youtube-transcript-api (free, no API key)
   - Others: Download audio → Whisper (local, via Ollama or standalone)
4. COMMENTS: Scrape top comments for audience signal
   - Crawlee stealth mode for all platforms
5. ANALYZE: Feed all data to LLM for:
   - Hook analysis (first 3 seconds / first sentence)
   - Emotional triggers (sentiment of transcript)
   - Pacing analysis (words per minute, cut frequency)
   - Keyword extraction (title, description, tags)
   - Viral factor scoring
6. OUTPUT: Structured "Viral Blueprint" report
```

---

## Apify Fallback

Keep Apify as **optional fallback** only:
- If self-hosted scraper fails for a specific site
- For pre-built Actors where building custom scraper isn't worth it
- Free tier still available when needed

**Implementation**: Apify is secondary, not primary. Scout agents try open-source first, fall back to Apify if available.

---

## Cost Impact

| Component | Before (Apify) | After (Self-Hosted) |
|-----------|-----------------|---------------------|
| Web scraping | $5-50/mo | $0 (own server) |
| Social scraping | $10-100/mo | $0 (own server) |
| LLM calls | Gemini API costs | $0 (Ollama local) |
| Search | Google API ($$$) | $0 (SearXNG) |
| **Total** | **$25-150+/mo** | **$0** (just electricity) |
