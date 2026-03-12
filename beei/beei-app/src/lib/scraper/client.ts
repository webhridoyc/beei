/**
 * Client for the Beei Python scraper microservice
 * Runs at localhost:8000 during development
 */

const SCRAPER_BASE = process.env.SCRAPER_URL || "http://localhost:8000";

// ── Types from Python API ─────────────────────────────────────

export interface ScrapeResult {
  url: string;
  title: string;
  content: string;
  markdown: string;
  metadata: Record<string, unknown>;
  links: string[];
  scraper_used: string;
}

export interface SearchResult {
  title: string;
  url: string;
  snippet: string;
  source: string;
}

export interface SearchResponse {
  query: string;
  results: SearchResult[];
  engine_used: string;
  total: number;
}

export interface VideoMetadata {
  platform: string;
  video_id: string;
  title: string;
  description: string;
  duration: number;
  views: number;
  likes: number;
  comments_count: number;
  upload_date: string;
  uploader: string;
  tags: string[];
  thumbnail: string;
  url: string;
}

export interface TranscriptSegment {
  text: string;
  start: number;
  duration: number;
}

export interface VideoResponse {
  metadata: VideoMetadata;
  transcript: TranscriptSegment[];
  transcript_text: string;
  comments: { author: string; text: string; likes: number; timestamp: string }[];
  extractor_used: string;
}

// ── HTTP helpers ──────────────────────────────────────────────

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${SCRAPER_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(60_000),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Scraper API error (${res.status}): ${err}`);
  }

  return res.json() as Promise<T>;
}

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${SCRAPER_BASE}${path}`, {
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Scraper API error (${res.status}): ${err}`);
  }
  return res.json() as Promise<T>;
}

// ── Public API ────────────────────────────────────────────────

/** Scrape a single URL for content */
export async function scrapeUrl(
  url: string,
  extractSchema?: Record<string, unknown>
): Promise<ScrapeResult> {
  return post<ScrapeResult>("/api/scrape/url", {
    url,
    extract_schema: extractSchema,
  });
}

/** Crawl multiple URLs in parallel */
export async function crawlUrls(
  urls: string[],
  maxPagesPerUrl = 3
): Promise<ScrapeResult[]> {
  return post<ScrapeResult[]>("/api/scrape/crawl", {
    urls,
    max_pages_per_url: maxPagesPerUrl,
  });
}

/** Search the web for a query */
export async function searchWeb(
  query: string,
  maxResults = 10,
  timeRange?: string
): Promise<SearchResponse> {
  return post<SearchResponse>("/api/search/web", {
    query,
    max_results: maxResults,
    time_range: timeRange,
  });
}

/** Search for news articles */
export async function searchNews(
  query: string,
  maxResults = 10,
  timeRange?: string
): Promise<SearchResponse> {
  return post<SearchResponse>("/api/search/news", {
    query,
    max_results: maxResults,
    time_range: timeRange,
  });
}

/** Extract full video data (metadata + transcript + comments) */
export async function extractVideo(url: string): Promise<VideoResponse> {
  return post<VideoResponse>("/api/video/extract", { url });
}

/** Quick video metadata only (no transcript) */
export async function extractVideoMetadata(url: string): Promise<VideoMetadata> {
  return post<VideoMetadata>("/api/video/metadata", { url });
}

/** Check if scraper service is running */
export async function isScraperAvailable(): Promise<boolean> {
  try {
    const data = await get<{ status: string }>("/health");
    return data.status === "ok";
  } catch {
    return false;
  }
}
