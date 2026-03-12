import {
  searchWeb,
  searchNews,
  scrapeUrl,
  crawlUrls,
  extractVideo,
  type SearchResult,
  type VideoResponse,
} from "../../scraper/client";

export interface ScoutResult {
  scoutType: string;
  target: string;
  sourceUsed: string;
  sourceUrls: string[];
  rawData: Record<string, unknown>[];
  fetchedAt: string;
}

// ── Search Scout: SERP results via DuckDuckGo / SearXNG ────────
export async function runSearchScout(target: string): Promise<ScoutResult> {
  const response = await searchWeb(target, 10);

  const items: Record<string, unknown>[] = response.results.map((r: SearchResult) => ({
    title: r.title,
    url: r.url,
    text: r.snippet,
    source: r.source,
  }));

  return {
    scoutType: "search",
    target,
    sourceUsed: response.engine_used,
    sourceUrls: response.results.map((r: SearchResult) => r.url),
    rawData: items,
    fetchedAt: new Date().toISOString(),
  };
}

// ── Web Scout: Page content via Crawl4AI ────────────────────────
export async function runWebScout(target: string): Promise<ScoutResult> {
  // If target looks like a URL, scrape it directly
  const isUrl = target.startsWith("http://") || target.startsWith("https://");

  if (isUrl) {
    const result = await scrapeUrl(target);
    return {
      scoutType: "web",
      target,
      sourceUsed: result.scraper_used,
      sourceUrls: [result.url],
      rawData: [
        {
          title: result.title,
          url: result.url,
          text: result.markdown || result.content,
          links: result.links,
        },
      ],
      fetchedAt: new Date().toISOString(),
    };
  }

  // Otherwise search first, then scrape top results
  const searchResponse = await searchWeb(target, 5);
  const urls = searchResponse.results.map((r: SearchResult) => r.url).slice(0, 5);

  if (urls.length === 0) {
    return {
      scoutType: "web",
      target,
      sourceUsed: "none",
      sourceUrls: [],
      rawData: [],
      fetchedAt: new Date().toISOString(),
    };
  }

  const scraped = await crawlUrls(urls);

  return {
    scoutType: "web",
    target,
    sourceUsed: scraped[0]?.scraper_used || "crawl4ai",
    sourceUrls: scraped.map((r) => r.url),
    rawData: scraped.map((r) => ({
      title: r.title,
      url: r.url,
      text: r.markdown || r.content,
      links: r.links,
    })),
    fetchedAt: new Date().toISOString(),
  };
}

// ── Social Scout: Search + scrape social platforms ──────────────
export async function runSocialScout(
  target: string,
  platform?: string
): Promise<ScoutResult> {
  // Use search to find social content, then scrape the URLs
  const searchQuery = platform
    ? `site:${platform}.com ${target}`
    : `${target} site:instagram.com OR site:tiktok.com OR site:twitter.com OR site:x.com`;

  const searchResponse = await searchWeb(searchQuery, 10);

  const items: Record<string, unknown>[] = searchResponse.results.map((r: SearchResult) => ({
    title: r.title,
    url: r.url,
    text: r.snippet,
    source: r.source,
    platform: platform || detectPlatformFromUrl(r.url),
  }));

  return {
    scoutType: "social",
    target,
    sourceUsed: searchResponse.engine_used,
    sourceUrls: searchResponse.results.map((r: SearchResult) => r.url),
    rawData: items,
    fetchedAt: new Date().toISOString(),
  };
}

// ── Competitor Scout: Deep crawl a specific URL ─────────────────
export async function runCompetitorScout(
  targetUrl: string
): Promise<ScoutResult> {
  const result = await scrapeUrl(targetUrl);

  // Also crawl internal links (up to 5)
  const internalLinks = (result.links || [])
    .filter((link: string) => {
      try {
        const base = new URL(targetUrl);
        const linked = new URL(link, targetUrl);
        return linked.hostname === base.hostname;
      } catch {
        return false;
      }
    })
    .slice(0, 5);

  const additionalPages = internalLinks.length > 0
    ? await crawlUrls(internalLinks)
    : [];

  const allPages = [result, ...additionalPages];

  return {
    scoutType: "competitor",
    target: targetUrl,
    sourceUsed: result.scraper_used,
    sourceUrls: allPages.map((r) => r.url),
    rawData: allPages.map((r) => ({
      title: r.title,
      url: r.url,
      text: r.markdown || r.content,
      links: r.links,
    })),
    fetchedAt: new Date().toISOString(),
  };
}

// ── Video Scout: Extract video metadata + transcript ────────────
export async function runVideoScout(
  target: string
): Promise<ScoutResult> {
  const videoData: VideoResponse = await extractVideo(target);

  const rawData: Record<string, unknown> = {
    title: videoData.metadata.title,
    url: videoData.metadata.url,
    platform: videoData.metadata.platform,
    description: videoData.metadata.description,
    duration: videoData.metadata.duration,
    views: videoData.metadata.views,
    likes: videoData.metadata.likes,
    commentsCount: videoData.metadata.comments_count,
    uploadDate: videoData.metadata.upload_date,
    uploader: videoData.metadata.uploader,
    tags: videoData.metadata.tags,
    thumbnail: videoData.metadata.thumbnail,
    transcript: videoData.transcript_text,
    comments: videoData.comments,
    text: `${videoData.metadata.title}\n\n${videoData.metadata.description}\n\nTranscript:\n${videoData.transcript_text}`,
  };

  return {
    scoutType: "video",
    target,
    sourceUsed: videoData.extractor_used,
    sourceUrls: [videoData.metadata.url],
    rawData: [rawData],
    fetchedAt: new Date().toISOString(),
  };
}

// ── Helper ──────────────────────────────────────────────────────
function detectPlatformFromUrl(url: string): string {
  if (url.includes("instagram.com")) return "instagram";
  if (url.includes("tiktok.com")) return "tiktok";
  if (url.includes("twitter.com") || url.includes("x.com")) return "twitter";
  if (url.includes("youtube.com") || url.includes("youtu.be")) return "youtube";
  if (url.includes("facebook.com") || url.includes("fb.watch")) return "facebook";
  return "web";
}

// ── Run scout by type ───────────────────────────────────────────
export async function runScout(
  type: string,
  target: string
): Promise<ScoutResult> {
  switch (type) {
    case "search":
      return runSearchScout(target);
    case "web":
      return runWebScout(target);
    case "social":
      return runSocialScout(target);
    case "competitor":
      return runCompetitorScout(target);
    case "video":
      return runVideoScout(target);
    default:
      return runSearchScout(target);
  }
}
