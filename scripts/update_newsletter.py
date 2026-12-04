#!/usr/bin/env python3
"""Refresh the list of past newsletter editions on /newsletter/.

Reads the public sitemap of the counter/productive beehiiv publication, then the
title, subtitle and date of each post, and rewrites the list between the
<!-- editions:start --> and <!-- editions:end --> markers in newsletter/index.html.

Run by .github/workflows/newsletter.yml every few hours. Uses only public pages,
so it needs no API key. If anything looks wrong it exits with an error and leaves
the page untouched, and GitHub emails the repo owner about the failed run.
"""

import html
import re
import sys
import urllib.request
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

PUBLICATION = "https://bitterbuilds.beehiiv.com"
PAGE = Path(__file__).resolve().parent.parent / "newsletter" / "index.html"
START, END = "<!-- editions:start -->", "<!-- editions:end -->"
HEADERS = {"User-Agent": "Mozilla/5.0 (compatible; site-newsletter-list/1.0)"}


def fetch(url):
    request = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(request, timeout=30) as response:
        return response.read().decode("utf-8", "replace")


def meta(page, prop):
    tag = re.search(rf'<meta[^>]+(?:property|name)="{re.escape(prop)}"[^>]*>', page)
    if not tag:
        return None
    value = re.search(r'content="([^"]*)"', tag.group(0))
    return html.unescape(value.group(1)).strip() if value else None


def editions():
    sitemap = fetch(f"{PUBLICATION}/sitemap.xml")
    urls = sorted(set(re.findall(rf"<loc>({re.escape(PUBLICATION)}/p/[^<]+)</loc>", sitemap)))
    posts = []
    for url in urls:
        page = fetch(url)
        title = meta(page, "og:title")
        published = meta(page, "article:published_time")
        if not title or not published:
            raise ValueError(f"Missing title or date on {url}")
        posts.append({
            "url": url,
            "title": title,
            "subtitle": meta(page, "og:description") or "",
            "date": datetime.fromisoformat(published.replace("Z", "+00:00")).astimezone(ZoneInfo("America/New_York")),
        })
    return sorted(posts, key=lambda p: p["date"], reverse=True)


def render(posts):
    rows = []
    for p in posts:
        subtitle = f'\n            <span class="edition-subtitle">{html.escape(p["subtitle"])}</span>' if p["subtitle"] else ""
        rows.append(
            f'          <li>\n'
            f'            <a href="{html.escape(p["url"])}" target="_blank" rel="noopener">\n'
            f'              <span class="edition-title">{html.escape(p["title"])}</span>\n'
            f'              <time datetime="{p["date"].date().isoformat()}">{p["date"].strftime("%B %-d, %Y")}</time>\n'
            f'            </a>{subtitle}\n'
            f'          </li>'
        )
    return "\n".join(rows)


def main():
    page = PAGE.read_text()
    if START not in page or END not in page:
        sys.exit(f"Markers {START} / {END} not found in {PAGE}")

    posts = editions()
    if not posts:
        sys.exit("Found no editions in the beehiiv sitemap; leaving the page as it is.")

    before, rest = page.split(START, 1)
    _, after = rest.split(END, 1)
    updated = f"{before}{START}\n{render(posts)}\n          {END}{after}"

    if updated == page:
        print(f"No change ({len(posts)} editions).")
        return
    PAGE.write_text(updated)
    print(f"Updated the list: {len(posts)} editions, newest '{posts[0]['title']}'.")


if __name__ == "__main__":
    main()
