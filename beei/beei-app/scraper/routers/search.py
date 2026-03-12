"""
Search router — DuckDuckGo primary, SearXNG when available
"""

import logging
from typing import Any

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

logger = logging.getLogger("beei-scraper.search")

router = APIRouter()


class SearchRequest(BaseModel):
    query: str
    max_results: int = 10
    region: str = "wt-wt"  # worldwide
    time_range: str | None = None  # d=day, w=week, m=month, y=year


class SearchResult(BaseModel):
    title: str
    url: str
    snippet: str
    source: str


class SearchResponse(BaseModel):
    query: str
    results: list[SearchResult]
    engine_used: str
    total: int


class NewsRequest(BaseModel):
    query: str
    max_results: int = 10
    time_range: str | None = None


# ── DuckDuckGo: Primary search (no API key needed) ───────────

async def _search_duckduckgo(
    query: str,
    max_results: int = 10,
    region: str = "wt-wt",
    time_range: str | None = None,
) -> list[dict[str, str]]:
    """Search using DuckDuckGo (duckduckgo-search library).
    Tries default backend first, falls back to 'lite' if 0 results."""
    from duckduckgo_search import DDGS

    for backend in (None, "lite"):
        results = []
        try:
            kwargs: dict = dict(
                region=region,
                timelimit=time_range,
                max_results=max_results,
            )
            if backend:
                kwargs["backend"] = backend
            with DDGS() as ddgs:
                for r in ddgs.text(query, **kwargs):
                    results.append({
                        "title": r.get("title", ""),
                        "url": r.get("href", ""),
                        "snippet": r.get("body", ""),
                        "source": "duckduckgo",
                    })
            if results:
                return results
        except Exception:
            continue
    return results


async def _search_news_duckduckgo(
    query: str,
    max_results: int = 10,
    time_range: str | None = None,
) -> list[dict[str, str]]:
    """Search news using DuckDuckGo."""
    from duckduckgo_search import DDGS

    results = []
    with DDGS() as ddgs:
        for r in ddgs.news(
            query,
            timelimit=time_range or "w",
            max_results=max_results,
        ):
            results.append({
                "title": r.get("title", ""),
                "url": r.get("url", ""),
                "snippet": r.get("body", ""),
                "source": "duckduckgo_news",
            })
    return results


async def _search_searxng(
    query: str,
    max_results: int = 10,
    time_range: str | None = None,
) -> list[dict[str, str]]:
    """Search using self-hosted SearXNG instance."""
    import httpx
    import os

    searxng_url = os.getenv("SEARXNG_URL", "http://localhost:8888")

    params = {
        "q": query,
        "format": "json",
        "pageno": 1,
    }
    if time_range:
        params["time_range"] = time_range

    async with httpx.AsyncClient(timeout=15.0) as client:
        resp = await client.get(f"{searxng_url}/search", params=params)
        resp.raise_for_status()

    data = resp.json()
    results = []
    for r in data.get("results", [])[:max_results]:
        results.append({
            "title": r.get("title", ""),
            "url": r.get("url", ""),
            "snippet": r.get("content", ""),
            "source": "searxng",
        })
    return results


@router.post("/web", response_model=SearchResponse)
async def search_web(req: SearchRequest):
    """Search the web. Tries SearXNG → DuckDuckGo."""
    errors = []

    # Try SearXNG first (if available)
    try:
        results = await _search_searxng(req.query, req.max_results, req.time_range)
        if results:
            return SearchResponse(
                query=req.query,
                results=[SearchResult(**r) for r in results],
                engine_used="searxng",
                total=len(results),
            )
    except Exception as e:
        errors.append(f"SearXNG: {e}")
        logger.debug(f"SearXNG unavailable: {e}")

    # DuckDuckGo fallback
    try:
        results = await _search_duckduckgo(req.query, req.max_results, req.region, req.time_range)
        return SearchResponse(
            query=req.query,
            results=[SearchResult(**r) for r in results],
            engine_used="duckduckgo",
            total=len(results),
        )
    except Exception as e:
        errors.append(f"DuckDuckGo: {e}")
        logger.error(f"All search engines failed: {errors}")
        raise HTTPException(status_code=500, detail=f"Search failed: {'; '.join(errors)}")


@router.post("/news", response_model=SearchResponse)
async def search_news(req: NewsRequest):
    """Search for news articles."""
    try:
        results = await _search_news_duckduckgo(req.query, req.max_results, req.time_range)
        return SearchResponse(
            query=req.query,
            results=[SearchResult(**r) for r in results],
            engine_used="duckduckgo_news",
            total=len(results),
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"News search failed: {e}")
