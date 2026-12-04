#!/usr/bin/env python3
"""Refresh data/youtube.json from the public YouTube RSS feed. No API key."""
import json
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / "data" / "youtube.json"
ATOM = "http://www.w3.org/2005/Atom"
YT = "http://www.youtube.com/xml/schemas/2015"
NS = {"a": ATOM, "yt": YT}


def main():
    existing = json.loads(DEST.read_text(encoding="utf-8")) if DEST.exists() else {}
    channel_id = str(existing.get("channelId", "")).strip()
    if not channel_id or channel_id.startswith("REPLACE"):
        raise SystemExit(
            "Set channelId in data/youtube.json to the UC… id for youtube.com/@seventhaura"
        )

    url = f"https://www.youtube.com/feeds/videos.xml?channel_id={channel_id}"
    with urllib.request.urlopen(url, timeout=30) as res:
        xml = res.read()
    root = ET.fromstring(xml)
    channel_title = root.findtext("a:title", default="", namespaces=NS)
    videos = []
    for entry in root.findall("a:entry", NS):
        video_id = entry.findtext("yt:videoId", default="", namespaces=NS)
        title = entry.findtext("a:title", default="", namespaces=NS)
        link = entry.find("a:link", NS)
        href = link.get("href") if link is not None else ""
        if not href and video_id:
            href = f"https://www.youtube.com/watch?v={video_id}"
        published = entry.findtext("a:published", default="", namespaces=NS)
        if title and href:
            videos.append({"title": title, "url": href, "published": published})

    out = {
        "channelId": channel_id,
        "channelTitle": channel_title,
        "source": url,
        "videos": videos,
    }
    DEST.write_text(json.dumps(out, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"wrote {len(videos)} videos for {channel_title}")


if __name__ == "__main__":
    main()
