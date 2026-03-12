"""
Web scraping router — Crawl4AI primary, ScrapeGraphAI fallback
"""

import logging
from typing import Any

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

logger = logging.getLogger("beei-scraper.scrape")

router = APIRouter()


class ScrapeRequest(BaseModel):
    url: str
    extract_schema: dict[str, Any] | None = None
    max_pages: int = 1


class ScrapeResult(BaseModel):
    url: str
    title: str
    content: str
    markdown: str
    metadata: dict[str, Any]
    links: list[str]
    scraper_used: str


class CrawlRequest(BaseModel):
    urls: list[str]
    max_pages_per_url: int = 3


# ── Crawl4AI: Primary web scraper ─────────────────────────────

async def _scrape_with_crawl4ai(url: str) -> dict[str, Any]:
    """Use Crawl4AI to scrape a single URL, returns markdown + metadata."""
    try:
        from crawl4ai import AsyncWebCrawler, CrawlerRunConfig, CacheMode

        config = CrawlerRunConfig(
            cache_mode=CacheMode.BYPASS,
            word_count_threshold=50,
            exclude_external_links=False,
            process_iframes=False,
        )

        async with AsyncWebCrawler() as crawler:
            result = await crawler.arun(url=url, config=config)

            if not result.success:
                raise Exception(f"Crawl4AI failed: {result.error_message}")

            return {
                "url": result.url,
                "title": result.metadata.get("title", "") if result.metadata else "",
                "content": result.cleaned_html or "",
                "markdown": result.markdown or "",
                "metadata": result.metadata or {},
                "links": [
                    link.get("href", "")
                    for link in (result.links.get("internal", []) + result.links.get("external", []))
                ] if result.links else [],
                "scraper_used": "crawl4ai",
            }
    except ImportError:
        raise ImportError("crawl4ai not installed. Run: pip install crawl4ai")


async def _scrape_with_scrapegraph(url: str, schema: dict[str, Any] | None = None) -> dict[str, Any]:
    """Fallback: ScrapeGraphAI for complex/unknown layouts."""
    try:
        from scrapegraphai.graphs import SmartScraperGraph

        prompt = "Extract the main content, title, author, and any important data from this page."
        if schema:
            prompt += f"\n\nExtract data matching this schema: {schema}"

        graph = SmartScraperGraph(
            prompt=prompt,
            source=url,
            config={
                "llm": {
                    "model": "ollama/llama3",
                    "base_url": "http://localhost:11434",
                    "temperature": 0.1,
                },
                "verbose": False,
            },
        )

        result = graph.run()

        return {
            "url": url,
            "title": result.get("title", ""),
            "content": str(result),
            "markdown": str(result),
            "metadata": result if isinstance(result, dict) else {"data": result},
            "links": [],
            "scraper_used": "scrapegraphai",
        }
    except ImportError:
        raise ImportError("scrapegraphai not installed. Run: pip install scrapegraphai")


async def _scrape_with_beautifulsoup(url: str) -> dict[str, Any]:
    """Minimal fallback using httpx + BeautifulSoup."""
    import httpx
    from bs4 import BeautifulSoup

    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
    }

    async with httpx.AsyncClient(follow_redirects=True, timeout=30.0) as client:
        resp = await client.get(url, headers=headers)
        resp.raise_for_status()

    soup = BeautifulSoup(resp.text, "html.parser")

    # Remove scripts and styles
    for tag in soup(["script", "style", "nav", "footer", "header"]):
        tag.decompose()

    title = soup.title.string if soup.title else ""
    text = soup.get_text(separator="\n", strip=True)
    links = [a.get("href", "") for a in soup.find_all("a", href=True)]

    return {
        "url": url,
        "title": title or "",
        "content": text[:10000],
        "markdown": text[:10000],
        "metadata": {"status_code": resp.status_code},
        "links": links[:50],
        "scraper_used": "beautifulsoup",
    }


@router.post("/url", response_model=ScrapeResult)
async def scrape_url(req: ScrapeRequest):
    """Scrape a single URL. Tries Crawl4AI → ScrapeGraphAI → BeautifulSoup."""
    errors = []

    # Try Crawl4AI first
    try:
        data = await _scrape_with_crawl4ai(req.url)
        return ScrapeResult(**data)
    except Exception as e:
        errors.append(f"Crawl4AI: {e}")
        logger.warning(f"Crawl4AI failed for {req.url}: {e}")

    # Try ScrapeGraphAI if schema provided or Crawl4AI failed
    if req.extract_schema:
        try:
            data = await _scrape_with_scrapegraph(req.url, req.extract_schema)
            return ScrapeResult(**data)
        except Exception as e:
            errors.append(f"ScrapeGraphAI: {e}")
            logger.warning(f"ScrapeGraphAI failed for {req.url}: {e}")

    # Fallback to BeautifulSoup
    try:
        data = await _scrape_with_beautifulsoup(req.url)
        return ScrapeResult(**data)
    except Exception as e:
        errors.append(f"BeautifulSoup: {e}")
        logger.error(f"All scrapers failed for {req.url}: {errors}")
        raise HTTPException(status_code=500, detail=f"All scrapers failed: {'; '.join(errors)}")


@router.post("/crawl", response_model=list[ScrapeResult])
async def crawl_urls(req: CrawlRequest):
    """Crawl multiple URLs in parallel."""
    import asyncio

    async def scrape_one(url: str) -> ScrapeResult | None:
        try:
            data = await _scrape_with_crawl4ai(url)
            return ScrapeResult(**data)
        except Exception:
            try:
                data = await _scrape_with_beautifulsoup(url)
                return ScrapeResult(**data)
            except Exception as e:
                logger.warning(f"Failed to scrape {url}: {e}")
                return None

    tasks = [scrape_one(url) for url in req.urls[:20]]  # Cap at 20 URLs
    results = await asyncio.gather(*tasks)
    return [r for r in results if r is not None]
