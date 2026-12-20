"""Read-only SEO verification for the published site or a local production build."""
import argparse
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from datetime import date
import json
from urllib.parse import urlsplit

from indexnow import HOST, ORIGIN, Page, canonical, request, sitemap_entries

CRAWLERS = {
    "baseline": "ShotexaReleaseAudit/1.0",
    "Googlebot": "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
    "bingbot": "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)",
    "OAI-SearchBot": "Mozilla/5.0 (compatible; OAI-SearchBot/1.4; +https://openai.com/searchbot)",
    "ChatGPT-User": "Mozilla/5.0 (compatible; ChatGPT-User/1.0; +https://openai.com/bot)",
    "GPTBot": "Mozilla/5.0 (compatible; GPTBot/1.2; +https://openai.com/gptbot)",
}
ROBOTS = {"user-agent: *", "allow: /", "disallow: /spikes/", f"sitemap: {ORIGIN}/sitemap.xml"}
PREVIEW_ROBOTS = {"user-agent: *", "disallow: /"}
DESIGN = {"/design-studio", "/christmas-card-maker", "/new-year-card-maker"}
WEDDING = {
    "/wedding-invitation-maker", "/haldi-invitation-maker",
    "/mehndi-invitation-maker", "/wedding-welcome-poster-maker",
    "/sangeet-invitation-maker", "/cocktail-invitation-maker", "/reception-invitation-maker",
    "/engagement-invitation-maker", "/save-the-date-maker", "/wedding-itinerary-maker",
}


def require(condition, message):
    if not condition:
        raise RuntimeError(message)


def inspect_page(origin, url, agent, preview):
    path = urlsplit(url).path or "/"
    status, headers, html = request(origin + path, headers={"User-Agent": agent})
    require(status == 200 and "text/html" in headers.get("Content-Type", ""), f"{path} returned {status}")
    page = Page(html)
    require(page.canonicals == [url], f"{path} lacks its exact canonical: {page.canonicals}")
    require(page.h1 == 1 and bool(" ".join(page.text).strip()), f"{path} lacks its SSR content")
    expected = "noindex, follow" if preview else "index, follow"
    require(page.meta.get("robots") == expected, f"{path} has the wrong robots metadata")
    if not preview:
        require("noindex" not in headers.get("X-Robots-Tag", "").lower(), f"{path} is not indexable")
    for name in ("description", "og:title", "og:description", "og:url", "og:image", "og:image:alt",
                 "twitter:title", "twitter:description", "twitter:image", "twitter:image:alt"):
        require(bool(page.meta.get(name)), f"{path} missing {name}")
    require(canonical(page.meta["og:url"]) == url, f"{path} Open Graph URL is not canonical")
    for name in ("og:image", "twitter:image"):
        image = urlsplit(page.meta[name])
        require(image.scheme == "https" and image.netloc == HOST, f"{path} has unexpected {name}")
    require(bool(page.title.strip()), f"{path} lacks a title")
    return page


def schema_types(page, url):
    require(len(page.schemas) == 1, f"{url} expected exactly one JSON-LD block")
    schema = page.schemas[0]
    require(schema.get("@context") == "https://schema.org", f"{url} schema context")
    graph = schema.get("@graph") or []
    require(len({node.get("@id") for node in graph}) == len(graph) and
            all(node.get("@id", "").startswith(url + ("/#" if url == ORIGIN else "#")) for node in graph),
            f"{url} invalid schema entity IDs")
    main = [node for node in graph if node["@type"] in ("WebPage", "CollectionPage")]
    require(len(main) == 1 and main[0].get("url") == url and
            main[0].get("name") == page.title and main[0].get("description") == page.meta["description"],
            f"{url} page schema disagrees with HTML metadata")
    for node in graph:
        if node["@type"] == "WebApplication":
            require(page.h1 == 1 and node.get("url") == url and node.get("offers", {}).get("price") == 0,
                    f"{url} invalid application markup")
        if node["@type"] == "BreadcrumbList":
            items = node["itemListElement"]
            section = "/design-studio" if urlsplit(url).path in DESIGN else "/tools"
            require([(item["position"], item["item"]) for item in items] ==
                    [(1, ORIGIN), (2, ORIGIN + section), (3, url)], f"{url} invalid breadcrumb")
    return [node["@type"] for node in graph]


def verify(origin, legacy, expected_count, preview):
    require(origin == ORIGIN or (urlsplit(origin).hostname in ("localhost", "127.0.0.1") and
            urlsplit(origin).scheme == "http" and not urlsplit(origin).path), "Use Shotexa or a loopback build")
    status, _, sitemap = request(origin + "/sitemap.xml")
    require(status == 200, f"Sitemap returned HTTP {status}")
    entries = sitemap_entries(sitemap)
    require(len(entries) == expected_count and sitemap.count("<loc>") == expected_count,
            f"Expected {expected_count} unique public canonicals")
    dated = {url: value for url, value in entries.items() if value}
    if not legacy:
        require(len(dated) >= 18, "Expected at least 18 source-backed lastmod values")
    for value in dated.values():
        parsed = date.fromisoformat(value)
        require(parsed.isoformat() == value and parsed <= date.today(), "Unexpected sitemap lastmod")

    robots_policy = PREVIEW_ROBOTS if preview else ROBOTS
    counts = Counter()
    for label, agent in CRAWLERS.items():
        status, _, robots_text = request(origin + "/robots.txt", headers={"User-Agent": agent})
        directives = [line.split(":", 1)[0].lower() + ":" + line.split(":", 1)[1]
                      for line in robots_text.splitlines() if ":" in line and not line.lstrip().startswith("#")]
        require(status == 200 and len(directives) == len(robots_policy) and set(directives) == robots_policy,
                f"Unexpected robots policy for {label}")
        with ThreadPoolExecutor(max_workers=6) as pool:
            tasks = {url: pool.submit(inspect_page, origin, url, agent, preview) for url in entries}
            pages = {url: task.result() for url, task in tasks.items()}
        if label == "baseline":
            require(len({p.title for p in pages.values()}) == expected_count, "Duplicate titles")
            require(len({p.meta["description"] for p in pages.values()}) == expected_count, "Duplicate descriptions")
            reference = {url: page.fingerprint() for url, page in pages.items()}
            for url, page in pages.items():
                if not legacy or page.schemas:
                    counts.update(schema_types(page, url))
                if not legacy:
                    require(page.meta.get("og:type") == "website", f"{url} missing og:type")
                    path = urlsplit(url).path
                    namespace = "/wedding" if path in WEDDING else "/design-studio" if path in DESIGN else None
                    if namespace:
                        expected = ORIGIN + namespace + "/social" + path + ".jpg"
                        require(page.meta["og:image"] == page.meta["twitter:image"] == expected,
                                f"{url} missing its dedicated share card")
        else:
            for url, page in pages.items():
                require(page.fingerprint() == reference[url], f"Rendered content differs for {label} at {url}")

    print(json.dumps({"origin": origin, "pages": len(entries), "lastmod": len(dated),
                      "robots": sorted(robots_policy), "crawler_checks": len(entries) * (len(CRAWLERS) - 1),
                      "structured_data_nodes": dict(counts)}, indent=2))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--origin", default=ORIGIN)
    parser.add_argument("--legacy", action="store_true", help="Allow the published pre-Batch 3 sitemap and schema")
    parser.add_argument("--expected-count", type=int, help="Override the release sitemap URL count")
    parser.add_argument("--preview", action="store_true", help="Expect noindex metadata and a blocked robots.txt on loopback")
    arguments = parser.parse_args()
    if arguments.preview and urlsplit(arguments.origin).hostname not in ("127.0.0.1", "localhost"):
        parser.error("--preview requires a loopback origin")
    count = arguments.expected_count or (43 if arguments.legacy else 52)
    verify(arguments.origin, arguments.legacy, count, arguments.preview)
