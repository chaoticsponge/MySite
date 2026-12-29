"""Build feed.xml (RSS 2.0) from the published articles, newest first."""
import re
from datetime import timezone
from email.utils import format_datetime
from html import unescape
from xml.sax.saxutils import escape

from blog_gen import (
    BASE_DIR,
    BLOG_SOURCES,
    extract_author_name,
    extract_schema_value,
    extract_title,
    infer_topics,
    parse_iso_date,
    to_absolute_url,
)

FEED_PATH = BASE_DIR / "feed.xml"
FEED_TITLE = "Emmanuel Rodriguez's blog"
FEED_DESCRIPTION = (
    "Practical cybersecurity and technology guides, educational explainers, "
    "and first-hand travel stories."
)


def extract_description(html):
    match = re.search(r'<meta name="description"\s+content="([^"]*)"', html)
    return re.sub(r"\s+", " ", unescape(match.group(1))).strip() if match else ""


def collect_articles():
    articles = []
    for source in BLOG_SOURCES:
        for path in sorted(source["path"].glob("*.html")):
            if "template" in path.name.lower():
                continue
            html = path.read_text(encoding="utf-8")
            rel_path = path.relative_to(BASE_DIR).as_posix()
            published = parse_iso_date(extract_schema_value(html, "datePublished")[:10])
            if not published:
                # File dates change on every copy, so never guess a date here.
                print(f"[{rel_path}] - left out of the feed: no datePublished")
                continue
            title = unescape(extract_title(path))
            articles.append({
                "title": title,
                "url": to_absolute_url(rel_path),
                "description": extract_description(html),
                "author": extract_author_name(html),
                "topics": infer_topics(rel_path, title),
                "published": published.replace(tzinfo=timezone.utc),
            })
    # The sort is stable, so same-day articles match the blog page order.
    articles.sort(key=lambda article: article["published"], reverse=True)
    return articles


def build_feed(articles):
    lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"'
        ' xmlns:dc="http://purl.org/dc/elements/1.1/">',
        "  <channel>",
        f"    <title>{escape(FEED_TITLE)}</title>",
        "    <link>https://emmr.me/blogpage</link>",
        f"    <description>{escape(FEED_DESCRIPTION)}</description>",
        "    <language>en</language>",
        '    <atom:link href="https://emmr.me/feed.xml" rel="self" type="application/rss+xml" />',
    ]
    for article in articles:
        lines += [
            "    <item>",
            f"      <title>{escape(article['title'])}</title>",
            f"      <link>{escape(article['url'])}</link>",
            f"      <guid>{escape(article['url'])}</guid>",
            f"      <pubDate>{format_datetime(article['published'], usegmt=True)}</pubDate>",
            f"      <dc:creator>{escape(article['author'])}</dc:creator>",
            *(f"      <category>{escape(topic)}</category>" for topic in article["topics"]),
            f"      <description>{escape(article['description'])}</description>",
            "    </item>",
        ]
    lines += ["  </channel>", "</rss>", ""]
    return "\n".join(lines)


if __name__ == "__main__":
    items = collect_articles()
    FEED_PATH.write_text(build_feed(items), encoding="utf-8", newline="\n")
    print(f"Feed generated with {len(items)} articles -> {FEED_PATH}")
