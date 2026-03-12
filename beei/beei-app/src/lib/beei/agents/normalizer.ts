import { v4 as uuidv4 } from "uuid";
import type { NormalizedItem } from "../schemas";
import type { ScoutResult } from "./scouts";

export function normalizeScoutResults(
  scoutResults: ScoutResult[]
): NormalizedItem[] {
  const seen = new Set<string>();
  const normalized: NormalizedItem[] = [];

  for (const scout of scoutResults) {
    for (const raw of scout.rawData) {
      const item = raw as Record<string, unknown>;

      const url =
        ((item.url || item.link || item.postUrl || item.webUrl || "") as string);
      const title =
        ((item.title ||
          item.name ||
          item.heading ||
          item.text?.toString().slice(0, 80) ||
          "Untitled") as string);

      // Deduplicate by URL + title hash
      const dedupeKey = `${url}::${title}`.toLowerCase();
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);

      const content =
        ((item.text ||
          item.description ||
          item.content ||
          item.markdown ||
          item.body ||
          item.snippet ||
          "") as string);

      // Extract metrics if available
      const metrics: Record<string, number> = {};
      for (const key of [
        "likes",
        "likesCount",
        "commentsCount",
        "sharesCount",
        "viewsCount",
        "views",
        "shares",
        "comments",
        "retweets",
        "retweetCount",
        "favoriteCount",
      ]) {
        if (typeof item[key] === "number") {
          metrics[key] = item[key] as number;
        }
      }

      normalized.push({
        id: uuidv4(),
        title: sanitize(title),
        content: sanitize(content).slice(0, 5000),
        sourceUrl: url,
        sourceType: scout.scoutType,
        author: (item.author || item.username || item.ownerUsername || undefined) as
          | string
          | undefined,
        publishedAt: (item.publishedAt ||
          item.date ||
          item.timestamp ||
          undefined) as string | undefined,
        fetchedAt: scout.fetchedAt,
        metrics: Object.keys(metrics).length > 0 ? metrics : undefined,
        rawSnippet: content.slice(0, 300) || undefined,
      });
    }
  }

  return normalized;
}

function sanitize(text: string): string {
  // Strip HTML tags and excessive whitespace
  return text
    .replace(/<[^>]*>/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
