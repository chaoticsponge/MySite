# MySite

## Upload commands:

```
python3 scripts/publish.py
git add . etc.
flyctl deploy --remote-only
```

## Assets directory

- All CSS lives under `assets/`
- When adding new stylesheets, drop them in `assets/` and reference them with relative paths from root.
- `assets/globalstyles.css` holds the shared colours, text sizes, corners, shadows and the page column. Page stylesheets only add what is unique to that page.
- Browsers keep stylesheets for up to four hours. When you change one, bump the `?v=` date on the stylesheet links in every page.
- If you relocate or rename a stylesheet, run `rg -n "old-name.css"` to update every `link` tag so pages don’t keep pointing at stale paths.
- https://icones.js.org/ rounded material

## File naming

- HTML files follow lowercase, dash-separated slugs (e.g. `travel/dj-singapore-template.html`, `blog/tryhackme-guide.html`) to avoid spaces/casing issues in URLs.
- When creating a new page, stick to this format and keep it under the appropriate section folder (`blog/`, `travel/`, etc.).
- If an existing page must be renamed, update the filename plus every internal link (run `rg -n "old-name"`), and double-check `sitemap.xml` so search engines get the new path.

## Home page photo grid

- `scripts/home-photo.js` colours the page grid with a photo and `assets/home.css` styles it. A different photo shows on each visit.
- To add a photo, follow the steps at the top of the script. Photos live in `assets/home/`.
- When you change either file, bump its `?v=` date in `index.html`.

## Blog list pictures

- Each post on `blogpage.html` shows a picture from `assets/blog/`, named after the article file: `SLUG.svg` for a black and white drawing (the colour behind it is added for you) or `SLUG.webp` for a 1200x420 photo.
- Without one, the post gets the default drawing for its folder. Run `python3 scripts/publish.py` after adding a picture.
- `scripts/blog-pictures.js` draws them and `assets/blogpage.css` styles the rows. When you change either file, bump its `?v=` date in `blogpage.html`.

## Blog post design

- Posts in `blog/` and `educational/` open with their blog list picture, use its colour, and end with one "read next" post. `assets/post.css` styles them and `scripts/post-design.js` draws the pictures. Code blocks are shared with the project pages: `assets/articlestyle.css`, `assets/copycode.css` and `scripts/copy-code.js`. Travel posts have their own look.
- `python3 scripts/publish.py` adds all of this to a new post. To choose the next post yourself, change the `href` on the page's `read-next` link and run it again.
- For a box, use `<aside class="tip"><strong>Tip</strong><p>...</p></aside>`. Put warnings under the intro in one `<p class="post-note">`.
- The packet filter in the Wireshark guide is `scripts/post-wireshark.js` and `assets/post-wireshark.css`.
- When you change any of these files, bump its `?v=` date in the posts and at the top of `scripts/blog_gen.py`.

## About page walk

- `scripts/about-world.js` draws the block world on `aboutme.html` and `assets/about.css` styles the text. Each `section.stop` in the page is one place on the walk, in the same order as `STOPS` and `PLACES` in the script.
- To add a stop, add a section to the page, a line to `STOPS` and a function to `PLACES`. To change only the words, edit the page.
- When you change either file, bump its `?v=` date in `aboutme.html`.

## Project case studies

- Pages live in `projects/` and use `assets/articlestyle.css` plus `assets/casestudy.css`. Each one has its own demo script, `scripts/case-*.js`. The AI Minecraft Bot page has no demo box: its house builds beside the text as the page scrolls (`assets/case-minecraft.css`).
- To add one, copy an existing page, then point its card on `projects.html` at the new page and add "Case study" to the card.
- When you change a demo script or `casestudy.css`, bump its `?v=` date in the pages that use it.

# Adding Photos Pipeline:

1. gen alt text
2. Crop to square
3. ImgOptim
4. Add `width` and `height` to the `<img>` tag, plus `loading="lazy"` unless it is visible when the page opens

## Article publishing checklist

Use this before uploading a new article:

- [ ] Save the file with a lowercase, dash-separated name in the correct folder:
  - `blog/` for cybersecurity and general tech
  - `educational/` for explainers, including blockchain
  - `travel/` for travel posts
- [ ] Add a unique `<title>` and matching page `<h1>`.
- [ ] Add a concise `<meta name="description">` describing the article.
- [ ] Set the clean canonical URL, without `.html`, in `<link rel="canonical">`.
- [ ] Add Open Graph metadata: `og:type`, `og:title`, `og:description`, `og:url`, and `og:site_name`.
- [ ] Add Twitter metadata: `twitter:card`, `twitter:title`, and `twitter:description`.
- [ ] Add or update the Article JSON-LD fields: `headline`, `description`, `url`, `author`, `datePublished`, `dateModified`, and `mainEntityOfPage`.
- [ ] Give every meaningful image descriptive `alt` text and use an empty `alt=""` only for decorative images.
- [ ] Check that internal links use clean root-relative URLs, for example `/blog/my-article`.
- [ ] Run `python3 scripts/publish.py` to add the article to the blog page and the RSS feed (`feed.xml`), add the author tag from the JSON-LD, calculate reading time, add breadcrumbs/byline information, infer filter topics, regenerate the sitemap, and check the diff for whitespace errors.
- [ ] Confirm the generated article has the expected filter topics on `blogpage.html`.
- [ ] Confirm the clean article URL appears in `sitemap.xml`.
- [ ] Preview locally with `python3 scripts/dev_server.py` and check desktop, mobile, light mode, and dark mode.

### Blog filter topics

The supported filter topics are `cybersecurity`, `tech`, `blockchain`, `educational`, and `travel`. `blog_gen.py` infers them from the article folder, filename, and title. If a new article is categorized incorrectly, update `infer_topics()` in `scripts/blog_gen.py`; do not only edit `data-topics` in `blogpage.html`, because the next generator run will rebuild that list.

## Local testing

- Clean URLs like `/blog/shodan-beginner-guide` will not work over `file://`.
- Run the local dev server instead:
  `python3 scripts/dev_server.py`
- Then open:
  `http://127.0.0.1:8000`

## Fly.io

Legacy files for fly.io have not been removed e.g. Dockerfile for preservation. Not required for github/cloudflare pages.

## Analytics v2

`scripts/analytics.js` follows the v2 tracker from
https://github.com/chaoticsponge/analytics_worker/blob/main/SAMPLE_ANALYTICS.js.
Each page loads it once using `defer`, a `data-endpoint`, and a fixed `data-page`
matching its clean canonical path (error pages use `/301`, `/403`, and `/404`).
The versioned script URL prevents an old cached tracker from being reused.

When adding a page, copy the script tag from an existing page and set its own
`data-page`. Add that same path to `vars.PUBLIC_PATHS` in the analytics Worker's
private configuration and redeploy that Worker. Unapproved paths are grouped as
`/[unlisted]`. Do not derive public page names from arbitrary requested URLs.

The tracker needs the v2 analytics Worker and its D1 migration. The old Worker
does not handle v2 cumulative updates correctly.
Do not commit the Worker's private configuration to this blog repository.
