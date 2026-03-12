function getApifyToken(): string {
  const token = process.env.APIFY_TOKEN;
  if (!token) throw new Error("APIFY_TOKEN is not set");
  return token;
}

const APIFY_BASE = "https://api.apify.com/v2";

interface ActorRunOptions {
  actorId: string;
  input: Record<string, unknown>;
  timeoutSecs?: number;
  memoryMbytes?: number;
}

export async function runActor(opts: ActorRunOptions): Promise<unknown[]> {
  const token = getApifyToken();
  const { actorId, input, timeoutSecs = 30, memoryMbytes = 256 } = opts;

  const runUrl = `${APIFY_BASE}/acts/${encodeURIComponent(actorId)}/runs?token=${token}&timeout=${timeoutSecs}&memory=${memoryMbytes}&waitForFinish=${timeoutSecs}`;

  const res = await fetch(runUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Apify actor ${actorId} failed (${res.status}): ${err}`);
  }

  const runData = await res.json();
  const datasetId = runData.data?.defaultDatasetId;
  if (!datasetId) return [];

  const dataUrl = `${APIFY_BASE}/datasets/${datasetId}/items?token=${token}&limit=50`;
  const dataRes = await fetch(dataUrl);
  if (!dataRes.ok) return [];

  return (await dataRes.json()) as unknown[];
}

// ── Actor Registry ──────────────────────────────────
export const ACTORS = {
  googleSearch: "apify/google-search-scraper",
  webBrowser: "apify/rag-web-browser",
  websiteCrawler: "apify/website-content-crawler",
  instagram: "apify/instagram-scraper",
  tiktok: "clockworks/tiktok-scraper",
  youtube: "bernardo/youtube-scraper",
  twitter: "apidojo/tweet-scraper",
} as const;

export const FALLBACK_MAP: Record<string, string[]> = {
  [ACTORS.instagram]: ["apify/instagram-profile-scraper", ACTORS.webBrowser],
  [ACTORS.tiktok]: [ACTORS.webBrowser],
  [ACTORS.youtube]: [ACTORS.webBrowser],
  [ACTORS.twitter]: [ACTORS.webBrowser],
  [ACTORS.googleSearch]: [ACTORS.webBrowser],
  [ACTORS.websiteCrawler]: [ACTORS.webBrowser],
};

export function getActorForPlatform(platform: string): string {
  const map: Record<string, string> = {
    instagram: ACTORS.instagram,
    tiktok: ACTORS.tiktok,
    youtube: ACTORS.youtube,
    twitter: ACTORS.twitter,
    x: ACTORS.twitter,
    web: ACTORS.webBrowser,
    google: ACTORS.googleSearch,
  };
  return map[platform.toLowerCase()] ?? ACTORS.googleSearch;
}

export async function runActorWithFallback(
  opts: ActorRunOptions
): Promise<{ data: unknown[]; actorUsed: string }> {
  try {
    const data = await runActor(opts);
    return { data, actorUsed: opts.actorId };
  } catch {
    const fallbacks = FALLBACK_MAP[opts.actorId] ?? [];
    for (const fallbackId of fallbacks) {
      try {
        const data = await runActor({ ...opts, actorId: fallbackId });
        return { data, actorUsed: fallbackId };
      } catch {
        continue;
      }
    }
    return { data: [], actorUsed: opts.actorId };
  }
}
