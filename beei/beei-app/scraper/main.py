"""
Beei Scraper Microservice — FastAPI
Provides: web scraping, search, video extraction
"""

import os
import json
import asyncio
import logging
from contextlib import asynccontextmanager
from typing import Any

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, HttpUrl

from routers import scrape, search, video

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("beei-scraper")


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Beei Scraper microservice starting...")
    yield
    logger.info("Beei Scraper microservice shutting down...")


app = FastAPI(
    title="Beei Scraper",
    version="0.1.0",
    description="Python microservice for web scraping, search, and video extraction",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount routers
app.include_router(scrape.router, prefix="/api/scrape", tags=["scraping"])
app.include_router(search.router, prefix="/api/search", tags=["search"])
app.include_router(video.router, prefix="/api/video", tags=["video"])


@app.get("/health")
async def health():
    return {"status": "ok", "service": "beei-scraper"}
