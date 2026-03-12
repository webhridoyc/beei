"""
Video extraction router — yt-dlp metadata + transcripts + Whisper fallback
"""

import logging
import json
import re
import subprocess
import sys
import tempfile
import os
from typing import Any

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

logger = logging.getLogger("beei-scraper.video")

router = APIRouter()


class VideoRequest(BaseModel):
    url: str


class VideoMetadata(BaseModel):
    platform: str
    video_id: str
    title: str
    description: str
    duration: int  # seconds
    views: int
    likes: int
    comments_count: int
    upload_date: str
    uploader: str
    tags: list[str]
    thumbnail: str
    url: str


class TranscriptSegment(BaseModel):
    text: str
    start: float
    duration: float


class VideoResponse(BaseModel):
    metadata: VideoMetadata
    transcript: list[TranscriptSegment]
    transcript_text: str
    comments: list[dict[str, Any]]
    extractor_used: str


# ── Platform detection ────────────────────────────────────────

PLATFORM_PATTERNS = {
    "youtube": [
        r"(?:youtube\.com/watch\?v=|youtu\.be/|youtube\.com/shorts/)([a-zA-Z0-9_-]+)",
    ],
    "tiktok": [
        r"tiktok\.com/@[^/]+/video/(\d+)",
        r"tiktok\.com/t/([a-zA-Z0-9]+)",
    ],
    "instagram": [
        r"instagram\.com/(?:reel|p)/([a-zA-Z0-9_-]+)",
    ],
    "facebook": [
        r"facebook\.com/.*/videos/(\d+)",
        r"fb\.watch/([a-zA-Z0-9]+)",
    ],
    "twitter": [
        r"(?:twitter|x)\.com/[^/]+/status/(\d+)",
    ],
}


def detect_platform(url: str) -> tuple[str, str]:
    """Detect platform and extract video ID from URL."""
    for platform, patterns in PLATFORM_PATTERNS.items():
        for pattern in patterns:
            match = re.search(pattern, url)
            if match:
                return platform, match.group(1)
    return "unknown", ""


# ── yt-dlp: Metadata extraction ──────────────────────────────

async def _extract_metadata_ytdlp(url: str) -> dict[str, Any]:
    """Extract video metadata using yt-dlp --dump-json."""
    try:
        result = subprocess.run(
            [sys.executable, "-m", "yt_dlp", "--dump-json", "--no-download", "--no-warnings", url],
            capture_output=True,
            text=True,
            timeout=60,
        )

        if result.returncode != 0:
            raise Exception(f"yt-dlp error: {result.stderr[:500]}")

        data = json.loads(result.stdout)

        platform, video_id = detect_platform(url)
        if not video_id:
            video_id = data.get("id", "")
        if platform == "unknown":
            platform = data.get("extractor", "unknown").lower()

        return {
            "platform": platform,
            "video_id": video_id,
            "title": data.get("title", ""),
            "description": (data.get("description", "") or "")[:2000],
            "duration": data.get("duration", 0) or 0,
            "views": data.get("view_count", 0) or 0,
            "likes": data.get("like_count", 0) or 0,
            "comments_count": data.get("comment_count", 0) or 0,
            "upload_date": data.get("upload_date", ""),
            "uploader": data.get("uploader", "") or data.get("channel", ""),
            "tags": (data.get("tags", []) or [])[:20],
            "thumbnail": data.get("thumbnail", ""),
            "url": data.get("webpage_url", url),
        }
    except FileNotFoundError:
        raise HTTPException(
            status_code=500,
            detail="yt-dlp not installed. Run: pip install yt-dlp"
        )
    except json.JSONDecodeError:
        raise HTTPException(status_code=500, detail="yt-dlp returned invalid JSON")


# ── YouTube transcript extraction ─────────────────────────────

async def _get_youtube_transcript(video_id: str) -> list[dict[str, Any]]:
    """Get YouTube transcript using youtube-transcript-api."""
    try:
        from youtube_transcript_api import YouTubeTranscriptApi

        transcript_list = YouTubeTranscriptApi.list_transcripts(video_id)

        # Try to get manually created transcript first, then auto-generated
        transcript = None
        try:
            transcript = transcript_list.find_manually_created_transcript(["en"])
        except Exception:
            try:
                transcript = transcript_list.find_generated_transcript(["en"])
            except Exception:
                # Try any available language and translate
                for t in transcript_list:
                    try:
                        transcript = t.translate("en")
                        break
                    except Exception:
                        continue

        if transcript is None:
            return []

        segments = transcript.fetch()
        return [
            {
                "text": seg.get("text", seg.text if hasattr(seg, "text") else str(seg)),
                "start": seg.get("start", seg.start if hasattr(seg, "start") else 0),
                "duration": seg.get("duration", seg.duration if hasattr(seg, "duration") else 0),
            }
            if isinstance(seg, dict)
            else {
                "text": seg.text if hasattr(seg, "text") else str(seg),
                "start": seg.start if hasattr(seg, "start") else 0,
                "duration": seg.duration if hasattr(seg, "duration") else 0,
            }
            for seg in segments
        ]
    except ImportError:
        logger.warning("youtube-transcript-api not installed")
        return []
    except Exception as e:
        logger.warning(f"Transcript extraction failed: {e}")
        return []


# ── Whisper fallback for non-YouTube ──────────────────────────

async def _transcribe_with_whisper(url: str) -> list[dict[str, Any]]:
    """Download audio and transcribe with Whisper via Ollama or standalone."""
    tmp_dir = tempfile.mkdtemp()
    audio_path = os.path.join(tmp_dir, "audio.mp3")

    try:
        # Download audio only
        result = subprocess.run(
            [
                sys.executable, "-m", "yt_dlp",
                "-x",
                "--audio-format", "mp3",
                "--audio-quality", "5",
                "-o", audio_path,
                "--no-warnings",
                url,
            ],
            capture_output=True,
            text=True,
            timeout=120,
        )

        if result.returncode != 0 or not os.path.exists(audio_path):
            return []

        # Try whisper CLI (pip install openai-whisper)
        try:
            whisper_result = subprocess.run(
                [
                    "whisper",
                    audio_path,
                    "--model", "base",
                    "--output_format", "json",
                    "--output_dir", tmp_dir,
                    "--language", "en",
                ],
                capture_output=True,
                text=True,
                timeout=300,
            )

            json_path = os.path.join(tmp_dir, "audio.json")
            if os.path.exists(json_path):
                with open(json_path, "r") as f:
                    data = json.load(f)
                return [
                    {
                        "text": seg.get("text", "").strip(),
                        "start": seg.get("start", 0),
                        "duration": seg.get("end", 0) - seg.get("start", 0),
                    }
                    for seg in data.get("segments", [])
                ]
        except FileNotFoundError:
            logger.warning("Whisper CLI not found")

        return []

    finally:
        # Cleanup temp files
        import shutil
        shutil.rmtree(tmp_dir, ignore_errors=True)


# ── Comment extraction ────────────────────────────────────────

async def _get_comments_ytdlp(url: str, max_comments: int = 30) -> list[dict[str, Any]]:
    """Extract top comments using yt-dlp."""
    try:
        result = subprocess.run(
            [
                sys.executable, "-m", "yt_dlp",
                "--dump-json",
                "--no-download",
                "--write-comments",
                "--extractor-args",
                f"youtube:max_comments={max_comments}",
                "--no-warnings",
                url,
            ],
            capture_output=True,
            text=True,
            timeout=60,
        )

        if result.returncode != 0:
            return []

        data = json.loads(result.stdout)
        raw_comments = data.get("comments", [])

        return [
            {
                "author": c.get("author", ""),
                "text": (c.get("text", "") or "")[:500],
                "likes": c.get("like_count", 0) or 0,
                "timestamp": c.get("timestamp", ""),
            }
            for c in raw_comments[:max_comments]
        ]
    except Exception as e:
        logger.warning(f"Comment extraction failed: {e}")
        return []


# ── Main endpoint ─────────────────────────────────────────────

@router.post("/extract", response_model=VideoResponse)
async def extract_video(req: VideoRequest):
    """Extract video metadata, transcript, and comments from any supported platform."""

    platform, video_id = detect_platform(req.url)

    # Step 1: Metadata via yt-dlp
    metadata = await _extract_metadata_ytdlp(req.url)

    # Step 2: Transcript
    transcript_segments: list[dict[str, Any]] = []

    if platform == "youtube" and video_id:
        # Try youtube-transcript-api first (faster, no download needed)
        transcript_segments = await _get_youtube_transcript(video_id)

    if not transcript_segments:
        # Fallback to Whisper for any platform
        transcript_segments = await _transcribe_with_whisper(req.url)

    transcript_text = " ".join(seg["text"] for seg in transcript_segments)

    # Step 3: Comments
    comments = await _get_comments_ytdlp(req.url)

    return VideoResponse(
        metadata=VideoMetadata(**metadata),
        transcript=[TranscriptSegment(**seg) for seg in transcript_segments],
        transcript_text=transcript_text,
        comments=comments,
        extractor_used=f"yt-dlp+{'youtube-transcript-api' if platform == 'youtube' else 'whisper'}",
    )


@router.post("/metadata", response_model=VideoMetadata)
async def video_metadata_only(req: VideoRequest):
    """Quick metadata-only extraction (no transcript or comments)."""
    metadata = await _extract_metadata_ytdlp(req.url)
    return VideoMetadata(**metadata)
