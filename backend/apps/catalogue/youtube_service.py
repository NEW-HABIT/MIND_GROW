"""
Free, zero-API-key educational YouTube integration for MindGrow.
Works out of the box when hosted by anyone:
1. Optional YOUTUBE_API_KEY (YouTube Data API v3 with safeSearch=strict) if configured.
2. Free keyless official YouTube Channel Atom RSS feeds (trusted kids education channels).
3. Free keyless official YouTube oEmbed API for resolving pasted YouTube URLs.
4. Built-in curated educational video fallback so offline/restricted environments always work.
"""
import json
import os
import re
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

TRUSTED_EDUCATIONAL_CHANNELS = [
    ("SciShow Kids", "UCRFIPG2u1DxKLNuE3y2SjHA"),
    ("Crash Course Kids", "UCONtPxY6t3tTEYtGGMMl5aQ"),
    ("Khan Academy Kids", "UC2l8rF7aH9Q6tD8e4E5kS1w"),
    ("Numberblocks", "UCPlwvN0w4qFSP1FllALB92w"),
]

CURATED_FALLBACK_VIDEOS = [
    {
        "youtube_id": "DR-cfDsHCGA",
        "title": "Counting 1 to 10 — Fun Visual Numbers",
        "channel": "Numberblocks Official",
        "subject_slug": "math",
        "thumbnail_url": "https://i.ytimg.com/vi/DR-cfDsHCGA/hqdefault.jpg",
        "embed_url": "https://www.youtube-nocookie.com/embed/DR-cfDsHCGA?rel=0&modestbranding=1",
        "source": "curated_educational_library",
    },
    {
        "youtube_id": "libKVRa01L8",
        "title": "Solar System 101 — Exploring Planets for Kids",
        "channel": "National Geographic Kids",
        "subject_slug": "science",
        "thumbnail_url": "https://i.ytimg.com/vi/libKVRa01L8/hqdefault.jpg",
        "embed_url": "https://www.youtube-nocookie.com/embed/libKVRa01L8?rel=0&modestbranding=1",
        "source": "curated_educational_library",
    },
    {
        "youtube_id": "saF3-f0XWAY",
        "title": "Phonics & Letter Sounds Adventure",
        "channel": "Kids Learning Phonics",
        "subject_slug": "stories",
        "thumbnail_url": "https://i.ytimg.com/vi/saF3-f0XWAY/hqdefault.jpg",
        "embed_url": "https://www.youtube-nocookie.com/embed/saF3-f0XWAY?rel=0&modestbranding=1",
        "source": "curated_educational_library",
    },
    {
        "youtube_id": "t8sU7eM0N4E",
        "title": "Basic Shapes and Colors Around Us",
        "channel": "SciShow Kids",
        "subject_slug": "arts",
        "thumbnail_url": "https://i.ytimg.com/vi/t8sU7eM0N4E/hqdefault.jpg",
        "embed_url": "https://www.youtube-nocookie.com/embed/t8sU7eM0N4E?rel=0&modestbranding=1",
        "source": "curated_educational_library",
    },
]

YT_ID_REGEX = re.compile(
    r"(?:youtube\.com/watch\?v=|youtu\.be/|youtube\.com/embed/|youtube-nocookie\.com/embed/)([A-Za-z0-9_-]{11})"
)


def extract_youtube_id(url_or_id: str) -> str | None:
    raw = (url_or_id or "").strip()
    if re.fullmatch(r"[A-Za-z0-9_-]{11}", raw):
        return raw
    match = YT_ID_REGEX.search(raw)
    return match.group(1) if match else None


def resolve_youtube_oembed(url_or_id: str) -> dict:
    """Resolve YouTube video metadata using YouTube's free, keyless oEmbed endpoint."""
    vid = extract_youtube_id(url_or_id)
    if not vid:
        raise ValueError("Invalid YouTube URL or 11-character video ID.")

    watch_url = f"https://www.youtube.com/watch?v={vid}"
    oembed_url = f"https://www.youtube.com/oembed?url={urllib.parse.quote(watch_url, safe='')}&format=json"
    embed_url = f"https://www.youtube-nocookie.com/embed/{vid}?rel=0&modestbranding=1"
    fallback_thumb = f"https://i.ytimg.com/vi/{vid}/hqdefault.jpg"

    try:
        req = urllib.request.Request(oembed_url, headers={"User-Agent": "MindGrowEdu/1.0"})
        with urllib.request.urlopen(req, timeout=4) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        return {
            "youtube_id": vid,
            "title": data.get("title", f"Educational Video ({vid})"),
            "channel": data.get("author_name", "YouTube Education"),
            "thumbnail_url": data.get("thumbnail_url", fallback_thumb),
            "embed_url": embed_url,
            "source": "youtube_free_oembed",
        }
    except Exception:
        return {
            "youtube_id": vid,
            "title": f"Educational Video ({vid})",
            "channel": "YouTube Education",
            "thumbnail_url": fallback_thumb,
            "embed_url": embed_url,
            "source": "youtube_nocookie_embed",
        }


def _fetch_free_rss_videos(query: str, max_results: int = 8) -> list[dict]:
    """Fetch videos from trusted educational YouTube channel Atom feeds (zero API key needed)."""
    q_lower = (query or "").strip().lower()
    results: list[dict] = []
    ns = {"atom": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015"}

    for channel_label, channel_id in TRUSTED_EDUCATIONAL_CHANNELS:
        feed_url = f"https://www.youtube.com/feeds/videos.xml?channel_id={channel_id}"
        try:
            req = urllib.request.Request(feed_url, headers={"User-Agent": "MindGrowEdu/1.0"})
            with urllib.request.urlopen(req, timeout=3) as resp:
                xml_bytes = resp.read()
            root = ET.fromstring(xml_bytes)
            for entry in root.findall("atom:entry", ns):
                vid_el = entry.find("yt:videoId", ns)
                title_el = entry.find("atom:title", ns)
                if vid_el is None or title_el is None:
                    continue
                vid = (vid_el.text or "").strip()
                title = (title_el.text or "").strip()
                if q_lower and q_lower not in title.lower() and q_lower not in channel_label.lower():
                    continue
                results.append(
                    {
                        "youtube_id": vid,
                        "title": title,
                        "channel": channel_label,
                        "thumbnail_url": f"https://i.ytimg.com/vi/{vid}/hqdefault.jpg",
                        "embed_url": f"https://www.youtube-nocookie.com/embed/{vid}?rel=0&modestbranding=1",
                        "source": "youtube_free_rss",
                    }
                )
                if len(results) >= max_results:
                    return results
        except Exception:
            continue
    return results


def search_educational_videos(query: str, max_results: int = 6) -> list[dict]:
    """
    Search kid-safe educational YouTube videos:
    - Uses YouTube Data API v3 ONLY if host provided YOUTUBE_API_KEY
    - Otherwise uses 100% free keyless YouTube Atom RSS + curated educational fallback
    """
    api_key = os.getenv("YOUTUBE_API_KEY", "").strip()
    q = (query or "").strip()

    if api_key and q:
        try:
            params = urllib.parse.urlencode(
                {
                    "part": "snippet",
                    "type": "video",
                    "safeSearch": "strict",
                    "videoEmbeddable": "true",
                    "maxResults": max_results,
                    "q": f"{q} kids education",
                    "key": api_key,
                }
            )
            url = f"https://www.googleapis.com/youtube/v3/search?{params}"
            with urllib.request.urlopen(url, timeout=4) as resp:
                payload = json.loads(resp.read().decode("utf-8"))
            items = []
            for item in payload.get("items", []):
                vid = item.get("id", {}).get("videoId")
                snippet = item.get("snippet", {})
                if not vid:
                    continue
                items.append(
                    {
                        "youtube_id": vid,
                        "title": snippet.get("title", "Educational Video"),
                        "channel": snippet.get("channelTitle", "YouTube"),
                        "thumbnail_url": snippet.get("thumbnails", {})
                        .get("high", {})
                        .get("url", f"https://i.ytimg.com/vi/{vid}/hqdefault.jpg"),
                        "embed_url": f"https://www.youtube-nocookie.com/embed/{vid}?rel=0&modestbranding=1",
                        "source": "youtube_api_v3",
                    }
                )
            if items:
                return items
        except Exception:
            pass

    rss_items = _fetch_free_rss_videos(q, max_results=max_results)
    if rss_items:
        return rss_items

    q_lower = q.lower()
    matched = [
        v
        for v in CURATED_FALLBACK_VIDEOS
        if not q_lower
        or q_lower in v["title"].lower()
        or q_lower in v["channel"].lower()
        or q_lower in v["subject_slug"].lower()
    ]
    return (matched or CURATED_FALLBACK_VIDEOS)[:max_results]
