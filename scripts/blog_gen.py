import os
import re
from datetime import datetime
from html import escape, unescape
from html.parser import HTMLParser
from pathlib import Path

# -------------------------------
# CONFIG
# -------------------------------
BASE_DIR = Path(__file__).resolve().parent.parent
BLOG_PAGE = BASE_DIR / "blogpage.html"

PIN_ICON = "/assets/icons/pin.svg"

BLOG_SOURCES = [
    {"path": BASE_DIR / "blog"},
    {"path": BASE_DIR / "travel"},
    {"path": BASE_DIR / "educational"},
]

DEFAULT_AUTHOR = "Emmanuel Rodriguez"
WORDS_PER_MINUTE = 200
# Folders whose posts use the shared design in assets/post.css
DESIGN_FOLDERS = ("blog", "educational")
POST_STYLE = '<link rel="stylesheet" href="/assets/post.css?v=20261231c" />'
POST_SCRIPT = '<script src="/scripts/post-design.js?v=20261231b" defer></script>'
FEED_LINK = '<link rel="alternate" type="application/rss+xml" title="Emmanuel Rodriguez\'s blog" href="/feed.xml" />'
SECTION_LABELS = {
    "blog": "Tech",
    "travel": "Travel",
    "educational": "Educational",
}

# -------------------------------
# HELPERS
# -------------------------------
def normalize_href(href):
    """Normalize href for comparisons (case-insensitive, no leading ./)."""
    return href.strip().lstrip("./").replace("\\", "/").lower()


def to_public_href(path_str):
    """Convert a repo-relative html path into the clean public URL path."""
    normalized = path_str.strip().replace("\\", "/")
    if normalized.endswith("/index.html"):
        normalized = normalized[:-10]
    elif normalized.endswith(".html"):
        normalized = normalized[:-5]
    if not normalized.startswith("/"):
        normalized = "/" + normalized
    return normalized or "/"


def to_absolute_url(path_or_href):
    """Convert a repo-relative path or public href into the full site URL."""
    public_href = to_public_href(path_or_href) if not str(path_or_href).startswith("/") else str(path_or_href)
    return f"https://emmr.me{public_href}"


def resolve_href_to_file(href):
    """Resolve a public href or repo-relative html path to a file in the repo."""
    normalized = href.strip()
    if normalized.startswith("/"):
        normalized = normalized[1:]
    normalized = normalized.lstrip("./").replace("\\", "/")
    if not normalized:
        normalized = "index.html"

    direct = BASE_DIR / normalized
    if direct.exists():
        return direct

    if not normalized.endswith(".html"):
        html_candidate = BASE_DIR / f"{normalized}.html"
        if html_candidate.exists():
            return html_candidate

        index_candidate = BASE_DIR / normalized / "index.html"
        if index_candidate.exists():
            return index_candidate

    return None


def extract_title(file_path):
    """Extract <title> or <h1> from HTML file."""
    try:
        with open(file_path, "r", encoding="utf-8") as f:
            html = f.read()
        match = re.search(r"<title>(.*?)</title>", html, re.IGNORECASE)
        if not match:
            match = re.search(r"<h1.*?>(.*?)</h1>", html, re.IGNORECASE)
        return match.group(1).strip() if match else os.path.basename(file_path)
    except Exception:
        return os.path.basename(file_path)


def strip_html(text):
    """Remove tags and normalize entities/whitespace."""
    text = re.sub(r"<[^>]+>", " ", text)
    text = unescape(text)
    return re.sub(r"\s+", " ", text).strip()


def extract_h1(html):
    """Extract the first visible h1."""
    match = re.search(r"<h1[^>]*>(.*?)</h1>", html, re.IGNORECASE | re.DOTALL)
    return strip_html(match.group(1)) if match else ""


def format_long_date(iso_date):
    """Convert YYYY-MM-DD to 'Month D, YYYY'."""
    try:
        return datetime.strptime(iso_date, "%Y-%m-%d").strftime("%B %-d, %Y")
    except ValueError:
        return iso_date


def format_short_date(iso_date):
    """Convert YYYY-MM-DD to 'Mon D, YYYY'."""
    try:
        return datetime.strptime(iso_date, "%Y-%m-%d").strftime("%b %-d, %Y")
    except ValueError:
        return iso_date


def parse_iso_date(iso_date):
    """Parse YYYY-MM-DD safely for comparisons."""
    try:
        return datetime.strptime(iso_date, "%Y-%m-%d")
    except ValueError:
        return None


def extract_schema_value(html, key):
    """Extract a simple JSON-LD string value like datePublished or author name."""
    match = re.search(rf'"{re.escape(key)}"\s*:\s*"([^"]+)"', html)
    return match.group(1).strip() if match else ""


def extract_author_name(html):
    """Extract author name from JSON-LD, falling back to the site default."""
    author_block = re.search(
        r'"author"\s*:\s*\{[^{}]*?"name"\s*:\s*"([^"]+)"',
        html,
        re.IGNORECASE,
    )
    if author_block:
        return author_block.group(1).strip()
    return DEFAULT_AUTHOR


def build_breadcrumb_html(path):
    """Build a consistent breadcrumb trail based on folder."""
    section_key = path.parent.name
    section_label = SECTION_LABELS.get(section_key, section_key.title())
    return (
        '        <nav class="article-breadcrumbs" aria-label="Breadcrumb">\n'
        '          <a href="/">Home</a>\n'
        '          <span aria-hidden="true">/</span>\n'
        '          <a href="/blogpage">Blog</a>\n'
        '          <span aria-hidden="true">/</span>\n'
        f'          <span>{section_label}</span>\n'
        '        </nav>'
    )


def build_article_meta_html(author, published, modified):
    """Build the visible byline/date line from schema dates."""
    published_label = format_long_date(published) if published else ""
    modified_label = format_long_date(modified) if modified else ""

    parts = [f"By {author}"]
    if published_label:
        parts.append(f"Published {published_label}")
    if modified_label:
        parts.append(f"Updated {modified_label}")

    return f'        <p class="article-meta">{" • ".join(parts)}</p>'


def sync_schema_modified_date(html, modified_iso):
    """Write dateModified back into JSON-LD when present."""
    if not modified_iso or not re.search(r'"dateModified"\s*:\s*"[^"]+"', html):
        return html
    return re.sub(
        r'("dateModified"\s*:\s*")[^"]+(")',
        lambda match: f'{match.group(1)}{modified_iso}{match.group(2)}',
        html,
        count=1,
    )


def sync_schema_main_entity(html, absolute_url):
    """Write mainEntityOfPage @id back into JSON-LD when present."""
    if not re.search(r'"mainEntityOfPage"\s*:\s*\{.*?"@id"\s*:\s*"[^"]+"', html, re.DOTALL):
        return html
    return re.sub(
        r'("@id"\s*:\s*")[^"]+(")',
        lambda match: f'{match.group(1)}{absolute_url}{match.group(2)}',
        html,
        count=1,
    )


def ensure_author_meta(html):
    """Add the author tag when missing, naming the author from the JSON-LD."""
    if re.search(r'<meta name="author"', html):
        return html
    author_html = f'  <meta name="author" content="{escape(extract_author_name(html))}" />'
    return re.sub(
        r'(<meta name="description"[^>]*>)',
        lambda match: f"{match.group(1)}\n{author_html}",
        html,
        count=1,
    )


def ensure_feed_link(html):
    """Let browsers and feed readers find the RSS feed from any article."""
    if 'type="application/rss+xml"' in html:
        return html
    return re.sub(
        r'(<link rel="canonical" href="[^"]+" ?/?>)',
        lambda match: f"{match.group(1)}\n  {FEED_LINK}",
        html,
        count=1,
    )


def ensure_article_url_meta(html, path):
    """Ensure article pages expose canonical and og:url for the clean public URL."""
    absolute_url = to_absolute_url(path.relative_to(BASE_DIR).as_posix())
    canonical_html = f'  <link rel="canonical" href="{absolute_url}" />'
    og_url_html = f'  <meta property="og:url" content="{absolute_url}" />'

    if re.search(r'<link rel="canonical" href="[^"]+" ?/?>', html):
        html = re.sub(
            r'[ \t]*<link rel="canonical" href="[^"]+" ?/?>',
            canonical_html,
            html,
            count=1,
        )
    else:
        html = re.sub(
            r'(<meta name="description"[^>]*>)',
            r"\1\n" + canonical_html,
            html,
            count=1,
        )

    if re.search(r'<meta property="og:url" content="[^"]+" ?/?>', html):
        html = re.sub(
            r'[ \t]*<meta property="og:url" content="[^"]+" ?/?>',
            og_url_html,
            html,
            count=1,
        )
    elif re.search(r'<meta property="og:description"[^>]*>', html):
        html = re.sub(
            r'(<meta property="og:description"[^>]*>)',
            r"\1\n" + og_url_html,
            html,
            count=1,
        )
    else:
        html = re.sub(
            r'(<link rel="canonical" href="[^"]+" ?/?>)',
            r"\1\n" + og_url_html,
            html,
            count=1,
        )

    html = sync_schema_main_entity(html, absolute_url)
    return html


def ensure_article_reader_script(html):
    """Ensure generated article pages load the shared reading-preferences control."""
    script = '  <script src="/scripts/article-reader.js" defer></script>'
    if '/scripts/article-reader.js' in html:
        return html
    if re.search(r'<script src="/scripts/theme-toggle\.js" defer></script>', html):
        return re.sub(
            r'(<script src="/scripts/theme-toggle\.js" defer></script>)',
            r'\1\n' + script,
            html,
            count=1,
        )
    return html.replace("</body>", f"{script}\n</body>", 1)


def ensure_mobile_nav_script(html):
    """Ensure generated article pages load the shared responsive navigation."""
    script = '  <script src="/scripts/mobile-nav.js" defer></script>'
    if '/scripts/mobile-nav.js' in html:
        return html
    if re.search(r'<script src="/scripts/theme-toggle\.js" defer></script>', html):
        return re.sub(
            r'(<script src="/scripts/theme-toggle\.js" defer></script>)',
            r'\1\n' + script,
            html,
            count=1,
        )
    return html.replace("</body>", f"{script}\n</body>", 1)


def ensure_command_palette_script(html):
    """Ensure generated article pages load the shared command palette."""
    script = '  <script src="/scripts/command-palette.js" defer></script>'
    if '/scripts/command-palette.js' in html:
        return html
    if re.search(r'<script src="/scripts/mobile-nav\.js" defer></script>', html):
        return re.sub(
            r'(<script src="/scripts/mobile-nav\.js" defer></script>)',
            r'\1\n' + script,
            html,
            count=1,
        )
    return html.replace("</body>", f"{script}\n</body>", 1)


def ensure_copy_code(html):
    """Give every page with code blocks the shared copy icon."""
    if '<pre class="mac-terminal"' not in html:
        return html
    if '/assets/copycode.css' not in html:
        html = re.sub(
            r'(<link rel="stylesheet" href="/assets/articlestyle\.css[^>]*>)',
            r'\1\n  <link rel="stylesheet" href="/assets/copycode.css?v=20261231" />',
            html,
            count=1,
        )
    if '/scripts/copy-code.js' not in html:
        script = '  <script src="/scripts/copy-code.js?v=20261231" defer></script>'
        html = html.replace("</body>", f"{script}\n</body>", 1)
    return html


def extract_article_dates(path):
    """Read schema dates from an article file, with filesystem fallback for publish date."""
    html = path.read_text(encoding="utf-8")
    published = extract_schema_value(html, "datePublished")
    modified = extract_schema_value(html, "dateModified")
    if not published:
      published = datetime.fromtimestamp(os.path.getctime(path)).strftime("%Y-%m-%d")
    return published, modified


def update_article_page(path):
    """Ensure article pages include breadcrumb and visible author/date metadata."""
    html = path.read_text(encoding="utf-8")
    original = html
    html = ensure_article_url_meta(html, path)
    html = ensure_author_meta(html)
    html = ensure_feed_link(html)
    html = ensure_article_reader_script(html)
    html = ensure_mobile_nav_script(html)
    html = ensure_command_palette_script(html)
    html = ensure_copy_code(html)

    breadcrumb_html = build_breadcrumb_html(path)

    if re.search(r'<nav class="article-breadcrumbs" aria-label="Breadcrumb">.*?</nav>', html, re.DOTALL):
        html = re.sub(
            r'[ \t]*<nav class="article-breadcrumbs" aria-label="Breadcrumb">.*?</nav>',
            breadcrumb_html,
            html,
            count=1,
            flags=re.DOTALL,
        )
    else:
        html = re.sub(
            r"(<article>)",
            r"\1\n" + breadcrumb_html + "\n",
            html,
            count=1,
        )

    author = extract_author_name(html)
    published = extract_schema_value(html, "datePublished")
    modified = extract_schema_value(html, "dateModified")
    if not published:
        published = datetime.fromtimestamp(os.path.getctime(path)).strftime("%Y-%m-%d")
    published_dt = parse_iso_date(published)
    modified_dt = parse_iso_date(modified)
    if published_dt and modified_dt and modified_dt < published_dt:
        modified = published
        html = sync_schema_modified_date(html, modified)
    article_meta_html = build_article_meta_html(author, published, modified)

    if re.search(r'<p class="article-meta">.*?</p>', html, re.DOTALL):
        html = re.sub(
            r'[ \t]*<p class="article-meta">.*?</p>',
            article_meta_html,
            html,
            count=1,
            flags=re.DOTALL,
        )
    else:
        html = re.sub(
            r"(<h1[^>]*>.*?</h1>)",
            r"\1\n" + article_meta_html,
            html,
            count=1,
            flags=re.DOTALL,
        )

    if html != original:
        path.write_text(html, encoding="utf-8")
        print(f"[{path.relative_to(BASE_DIR).as_posix()}] - article metadata updated")
    else:
        print(f"[{path.relative_to(BASE_DIR).as_posix()}] - article metadata unchanged")

class ArticleTextParser(HTMLParser):
    """Collect the visible text inside every <article> on a page."""

    SKIPPED_TAGS = {"script", "style", "nav"}

    def __init__(self):
        super().__init__()
        self.in_article = False
        self.skip_depth = 0
        self.chunks = []

    def handle_starttag(self, tag, attrs):
        if tag == "article":
            self.in_article = True
        elif tag in self.SKIPPED_TAGS:
            self.skip_depth += 1

    def handle_endtag(self, tag):
        # </main> also ends an article, in case its closing tag is missing.
        if tag in ("article", "main"):
            self.in_article = False
        elif tag in self.SKIPPED_TAGS and self.skip_depth:
            self.skip_depth -= 1

    def handle_data(self, data):
        if self.in_article and not self.skip_depth:
            self.chunks.append(data)


def count_article_words(html):
    """Count words a reader sees in the article, ignoring stand-alone symbols."""
    parser = ArticleTextParser()
    parser.feed(html)
    parser.close()
    return sum(
        any(char.isalnum() for char in word)
        for word in " ".join(parser.chunks).split()
    )


def estimate_reading_time(file_path):
    """Estimate reading time from the visible article text."""
    try:
        with open(file_path, "r", encoding="utf-8") as f:
            words = count_article_words(f.read())
        if not words:
            return ""
        minutes = max(1, int(round(words / WORDS_PER_MINUTE)))
        return f"{minutes} min read"
    except Exception:
        return ""

def format_date(path):
    """Use file creation date for display."""
    ts = os.path.getctime(path)
    dt = datetime.fromtimestamp(ts)
    return dt.strftime("%b %-d, %Y")

def parse_display_date(date_str, fallback_path):
    """Convert displayed date (e.g., 'Jan 3, 2024') into a datetime for sorting."""
    cleaned = date_str.strip()
    match = re.match(r"([A-Za-z]{3})\s+(\d{1,2}),\s*(\d{4})", cleaned)
    if match:
        month, day, year = match.groups()
        try:
            normalized = f"{month} {int(day):02d} {year}"
            return datetime.strptime(normalized, "%b %d %Y")
        except ValueError:
            pass
    # Fallback to filesystem modification time if parsing fails
    return datetime.fromtimestamp(os.path.getmtime(fallback_path))
def infer_topics(post_path, title):
    """Infer shareable filter topics from a post's section, path, and title."""
    searchable = f"{post_path} {title}".lower()
    topics = []

    if str(post_path).startswith("travel/"):
        return ["travel"]
    if str(post_path).startswith("educational/"):
        topics.append("educational")

    cybersecurity_terms = (
        "cybersecurity", "metasploit", "shodan", "tryhackme", "dvwa",
        "wireshark", "encryption", "security",
    )
    blockchain_terms = ("blockchain", "zero-knowledge", "zero knowledge", "zkp")
    tech_terms = (
        "git", "gitea", "raspberry", "quantum", "blockchain", "zero-knowledge",
        "cybersecurity", "metasploit", "shodan", "tryhackme", "dvwa", "wireshark",
    )

    if any(term in searchable for term in cybersecurity_terms):
        topics.append("cybersecurity")
    if any(term in searchable for term in blockchain_terms):
        topics.append("blockchain")
    if str(post_path).startswith("blog/") or any(term in searchable for term in tech_terms):
        topics.append("tech")

    return list(dict.fromkeys(topics)) or ["educational"]


def find_picture(post_path):
    """Find a post's picture in assets/blog, or the default one for its folder."""
    path = Path(post_path)
    for name in (f"{path.stem}.svg", f"{path.stem}.webp"):
        if (BASE_DIR / "assets" / "blog" / name).exists():
            return f"/assets/blog/{name}"
    return f"/assets/blog/default-{path.parent.name}.svg"


def generate_post_entry(post_path, title, date_str, reading_time):
    """Generate HTML list item for a post."""
    meta = f"{date_str} · {reading_time}" if reading_time else date_str
    public_href = to_public_href(post_path)
    topics = " ".join(infer_topics(post_path, title))
    return f"""
  <li data-topics="{topics}" data-picture="{find_picture(post_path)}">
    <a href="{public_href}" class="post-link">
      <span class="post-copy">
        <span class="post-title">{title}</span>
        <span class="post-meta">{meta}</span>
      </span>
    </a>
  </li>
""".strip()

# -------------------------------
# MAIN UPDATE FUNCTION
# -------------------------------
def update_blogpage():
    with open(BLOG_PAGE, "r", encoding="utf-8") as f:
        content = f.read()

    pattern = r'(<ul class="posts-list">)(.*?)(</ul>)'
    match = re.search(pattern, content, flags=re.DOTALL)
    if not match:
        print("❌ Could not find <ul class=\"posts-list\"> in blogpage.html")
        return

    current_list = match.group(2)

    # -------------------------------
    # Detect pinned posts
    # -------------------------------
    pinned_matches = re.findall(
        r'(<li>.*?' + re.escape(PIN_ICON) + r'.*?</li>)', current_list, flags=re.DOTALL
    )
    pinned_links_raw = re.findall(r'href="([^"]+)"', "\n".join(pinned_matches))
    pinned_links = {normalize_href(link) for link in pinned_links_raw}

    valid_pinned, removed_pinned = [], []
    for block in pinned_matches:
        link_match = re.search(r'href="([^"]+)"', block)
        if link_match:
            link = link_match.group(1)
            if resolve_href_to_file(link):
                valid_pinned.append(block)
                print(f"[{link}] - pinned (kept)")
            else:
                removed_pinned.append(link)
                print(f"[{link}] - deleted (missing pinned post)")

    posts, added_posts, unchanged_posts = [], [], []
    all_current_posts_raw = re.findall(r'href="([^"]+)"', current_list)
    all_current_posts = {normalize_href(href) for href in all_current_posts_raw}

    for source in BLOG_SOURCES:
        folder = source["path"]

        if not folder.exists():
            continue
        for file in sorted(os.listdir(folder)):
            if not file.endswith(".html") or "template" in file.lower():
                continue

            path = folder / file
            rel_path = path.relative_to(BASE_DIR).as_posix()
            public_href = to_public_href(rel_path)
            normalized_rel_path = normalize_href(public_href)

            if normalized_rel_path in pinned_links:
                continue

            title = extract_title(path)
            reading_time = estimate_reading_time(path)
            published, _ = extract_article_dates(path)
            date_str = format_short_date(published) if published else format_date(path)

            display_dt = parse_display_date(date_str, path)
            posts.append(
                (
                    display_dt,
                    generate_post_entry(rel_path, title, date_str, reading_time),
                )
            )

            if normalized_rel_path in all_current_posts:
                unchanged_posts.append(rel_path)
                print(f"[{rel_path}] - unchanged")
            else:
                added_posts.append(rel_path)
                print(f"[{rel_path}] - added")

    # ✅ Sort non-pinned posts by creation date (newest first)
    posts.sort(key=lambda x: x[0], reverse=True)

    # Detect removed (deleted) posts
    removed_posts = [href for href in all_current_posts_raw if not resolve_href_to_file(href)]
    for r in removed_posts:
        print(f"[{r}] - deleted")

    # -------------------------------
    # Rebuild HTML
    # -------------------------------
    new_posts_html = ""
    if valid_pinned:
        new_posts_html += "\n".join(valid_pinned) + "\n\n<!-- --- Pinned Above --- -->\n\n"
    new_posts_html += "\n\n".join(p[1] for p in posts)

    updated = re.sub(pattern, f"\\1\n{new_posts_html}\n\\3", content, flags=re.DOTALL)

    with open(BLOG_PAGE, "w", encoding="utf-8") as f:
        f.write(updated)

    # -------------------------------
    # Summary
    # -------------------------------
    print("\n--- SUMMARY ---")
    print(f"Updated: {BLOG_PAGE}")
    print(f"{len(valid_pinned)} pinned kept")
    print(f"{len(added_posts)} added")
    print(f"{len(unchanged_posts)} unchanged")
    print(f"{len(removed_posts) + len(removed_pinned)} removed")


def update_article_pages():
    """Normalize breadcrumb and visible article metadata across article folders."""
    for source in BLOG_SOURCES:
        folder = source["path"]
        if not folder.exists():
            continue
        for file in sorted(os.listdir(folder)):
            if not file.endswith(".html") or "template" in file.lower():
                continue
            update_article_page(folder / file)

# -------------------------------
# POST DESIGN
# -------------------------------
def list_posts():
    """Read every post from blogpage.html, with the colour the blog list gives it."""
    script = (BASE_DIR / "scripts" / "blog-pictures.js").read_text(encoding="utf-8")
    grounds = re.search(r"GROUNDS = \[(.*?)\];", script, re.DOTALL).group(1)
    grounds = [" ".join(rgb) for rgb in re.findall(r"\[(\d+), (\d+), (\d+)\]", grounds)]
    found = re.findall(
        r'<li data-topics="([^"]*)" data-picture="([^"]*)">\s*<a href="([^"]*)".*?'
        r'<span class="post-title">(.*?)</span>\s*<span class="post-meta">(.*?)</span>',
        BLOG_PAGE.read_text(encoding="utf-8"),
        re.DOTALL,
    )
    posts = {}
    for i, (topics, picture, href, title, meta) in enumerate(found):
        seed = len(found) - i  # counted from the oldest post, as blog-pictures.js does
        posts[href] = {
            "href": href,
            "topics": topics.split(),
            "title": title,
            "time": meta.split(" · ")[-1] if " · " in meta else "",
            "design": (
                f'data-picture="{picture}" data-seed="{seed}" '
                f'style="--ground: {grounds[seed % len(grounds)]}"'
            ),
        }
    return posts


def choose_next(post, posts):
    """Pick the newest other post that shares the most topics."""
    others = [other for other in posts.values() if other["href"] != post["href"]]
    return max(others, key=lambda other: len(set(other["topics"]) & set(post["topics"])))["href"]


def build_read_next(post):
    """The "read next" row, with the post's picture, title and reading time."""
    time = f'\n        <span class="label">{post["time"]}</span>' if post["time"] else ""
    return (
        f'<a class="read-next" href="{post["href"]}" {post["design"]}>\n'
        '        <span class="label">Read next</span>\n'
        f'        <span class="title">{post["title"]}</span>{time}\n'
        '      </a>'
    )


def update_post_design():
    """Give posts their picture, colour and "read next". Travel posts have their own look."""
    posts = list_posts()
    for href, post in posts.items():
        path = resolve_href_to_file(href)
        if not path or path.parent.name not in DESIGN_FOLDERS:
            continue
        html = original = path.read_text(encoding="utf-8")

        if "/assets/post.css" not in html:
            html = re.sub(
                r'(<link rel="stylesheet" href="/assets/(?:copycode|articlestyle)\.css[^>]*>)(?!\s*<link rel="stylesheet")',
                lambda match: f"{match.group(1)}\n  {POST_STYLE}",
                html,
                count=1,
            )
        if "/scripts/post-design.js" not in html:
            html = html.replace("</body>", f"  {POST_SCRIPT}\n</body>", 1)

        # The page takes its colour from <html>, the opening picture from the header
        ground = re.search(r'style="[^"]*"', post["design"]).group(0)
        html = re.sub(r'<html lang="en"[^>]*>', f'<html lang="en" {ground}>', html, count=1)
        header = f'<header class="post-head" {post["design"]}>'
        if '<header class="post-head"' in html:
            html = re.sub(r'<header class="post-head"[^>]*>', header, html, count=1)
        else:
            html = re.sub(
                r'[ \t]*(<nav class="article-breadcrumbs".*?<p class="article-meta">.*?</p>)',
                lambda match: f"        {header}\n        {match.group(1)}\n        </header>",
                html,
                count=1,
                flags=re.DOTALL,
            )

        # Keep the post chosen in the page; pick one only when there is none
        current = re.search(r'<a class="read-next" href="([^"]+)".*?</a>', html, re.DOTALL)
        chosen = current.group(1) if current else ""
        if chosen not in posts:
            chosen = choose_next(post, posts)
        row = build_read_next(posts[chosen])
        if current:
            html = html.replace(current.group(0), row, 1)
        else:
            html = html.replace("</article>", f"</article>\n\n      {row}", 1)

        if html != original:
            path.write_text(html, encoding="utf-8")
            print(f"[{href}] - design updated")

# -------------------------------
if __name__ == "__main__":
    update_article_pages()
    update_blogpage()
    update_post_design()
