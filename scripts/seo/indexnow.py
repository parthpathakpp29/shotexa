"""Compare public production snapshots and notify IndexNow after activation."""
import argparse
import concurrent.futures
import datetime as dt
import hashlib
import json
import os
from pathlib import Path
import re
import sys
import time
from email.utils import parsedate_to_datetime
from html.parser import HTMLParser
from urllib.error import HTTPError, URLError
from urllib.parse import parse_qs, urljoin, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener
from xml.etree import ElementTree

HOST = "shotexa.com"
ORIGIN = f"https://{HOST}"
ENDPOINT = "https://api.indexnow.org/indexnow"
DEPLOYMENT = re.compile(r"dpl_[a-zA-Z0-9]+")
KEY = re.compile(r"[a-zA-Z0-9-]{8,128}")
PUBLIC_PATH = re.compile(r"/(?:(?:alternatives/)?[a-z0-9]+(?:-[a-z0-9]+)*)?")
PRIVATE_PREFIXES = {"/api", "/spikes", "/share", "/workspace", "/uploads", "/drafts"}
XML = "{http://www.sitemaps.org/schemas/sitemap/0.9}"


class ReleaseError(RuntimeError):
    pass


class NoRedirects(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def request(url, *, headers=None, body=None):
    request_headers = {"User-Agent": "ShotexaReleaseCheck/1.0", "Cache-Control": "no-cache", **(headers or {})}
    req = Request(url, data=body, headers=request_headers)
    try:
        with build_opener(NoRedirects()).open(req, timeout=12) as response:
            payload = response.read(3_000_001)
            if len(payload) > 3_000_000:
                raise ReleaseError("Unexpectedly large HTTP response")
            return response.status, response.headers, payload.decode("utf-8", errors="replace")
    except HTTPError as error:
        with error:
            return error.code, error.headers, ""


def canonical(url):
    parts = urlsplit(url)
    if parts.scheme != "https" or parts.netloc != HOST or parts.query or parts.fragment:
        return None
    path = parts.path or "/"
    if not PUBLIC_PATH.fullmatch(path) or "/" + path.split("/")[1] in PRIVATE_PREFIXES:
        return None
    result = ORIGIN + ("" if path == "/" else path)
    return result if url in (result, ORIGIN + "/") else None


def sitemap_entries(data):
    root = ElementTree.fromstring(data)
    if root.tag != XML + "urlset":
        raise ReleaseError("Expected a canonical XML sitemap urlset")
    entries = {}
    for row in root.findall(XML + "url"):
        location = row.findtext(XML + "loc", "")
        url = canonical(location)
        if url is None:
            continue
        lastmod = row.findtext(XML + "lastmod")
        if url in entries and entries[url] != lastmod:
            raise ReleaseError("Conflicting lastmod for one canonical")
        entries[url] = lastmod
    if ORIGIN not in entries or len(entries) > 10_000:
        raise ReleaseError("Sitemap did not contain a supported canonical URL set")
    return entries


class Page(HTMLParser):
    """Read rendered page information, omitting scripts, styles and build output."""
    def __init__(self, html):
        super().__init__(convert_charrefs=True)
        self.title = ""
        self.h1 = 0
        self._title = False
        self._main = False
        self._ignored = None
        self._json = None
        self.text = []
        self.links = []
        self.images = []
        self.meta = {}
        self.canonicals = []
        self.schemas = []
        self.feed(html)
        self.close()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if self._ignored:
            return
        if tag in {"script", "style"}:
            self._ignored = tag
            if attrs.get("type") == "application/ld+json":
                self._json = ""
        elif tag == "title":
            self._title = True
        elif tag == "meta":
            name = attrs.get("name") or attrs.get("property")
            if name and attrs.get("content"):
                self.meta[name.lower()] = attrs["content"]
        elif tag == "link" and attrs.get("rel") == "canonical":
            self.canonicals.append(attrs.get("href"))
        elif tag == "main":
            self._main = True
        elif tag == "h1":
            self.h1 += 1
        elif self._main and tag == "a" and attrs.get("href"):
            self.links.append(attrs["href"])
        elif self._main and tag == "img":
            source = attrs.get("src") or ""
            if source.startswith("/_next/image?"):
                source = parse_qs(urlsplit(source).query).get("url", [""])[0]
            if source.startswith("/"):
                self.images.append((source, attrs.get("alt") or ""))

    def handle_endtag(self, tag):
        if tag == self._ignored:
            if self._json is not None:
                self.schemas.append(json.loads(self._json))
                self._json = None
            self._ignored = None
        elif tag == "title":
            self._title = False
        elif tag == "main":
            self._main = False

    def handle_data(self, data):
        if self._ignored:
            if self._json is not None:
                self._json += data
        elif self._title:
            self.title += data
        elif self._main:
            self.text.append(data)

    def fingerprint(self):
        tags = {name: value for name, value in self.meta.items()
                if name == "description" or name.startswith(("og:", "twitter:"))}
        for field in ("og:image", "twitter:image"):
            if field in tags:
                tags[field] = tags[field].split("?", 1)[0]
        material = [self.title, tags, " ".join(" ".join(self.text).split()),
                    sorted(set(self.links)), sorted(set(self.images)), self.schemas]
        data = json.dumps(material, sort_keys=True, ensure_ascii=False)
        return hashlib.sha256(data.encode()).hexdigest()


def page_snapshot(url, lastmod, fetch):
    status, headers, body = fetch(url)
    if status != 200 or "text/html" not in headers.get("Content-Type", ""):
        raise ReleaseError(f"Expected public HTML at {url}, received HTTP {status}")
    page = Page(body)
    if (len(page.canonicals) != 1 or canonical(page.canonicals[0] or "") != url or
            re.search(r"\b(?:noindex|none)\b", " ".join((
                page.meta.get("robots", ""), page.meta.get("bingbot", ""),
                headers.get("X-Robots-Tag", ""))), re.I) or
            not page.title.strip() or not page.meta.get("description") or not page.text):
        raise ReleaseError(f"Page is not a public indexable self-canonical at {url}")
    return {"digest": page.fingerprint(), "lastmod": lastmod}


def snapshot(fetch=request):
    status, _, data = fetch(ORIGIN + "/sitemap.xml")
    if status != 200:
        raise ReleaseError(f"Production sitemap returned HTTP {status}")
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        tasks = {url: pool.submit(page_snapshot, url, lastmod, fetch)
                 for url, lastmod in sitemap_entries(data).items()}
        return {url: task.result() for url, task in sorted(tasks.items())}


def changes(previous, current, fetch=request):
    added = sorted(current.keys() - previous.keys())
    updated = sorted(url for url in previous.keys() & current.keys() if current[url] != previous[url])
    removed = sorted(previous.keys() - current.keys())
    for url in removed:
        status, headers, _ = fetch(url)
        destination = canonical(urljoin(url, headers.get("Location", "")))
        if status not in (404, 410) and not (
            status in (301, 308) and destination in current and destination != url
        ):
            raise ReleaseError(f"Cannot confirm removal of {url} (HTTP {status})")
    return {"added": added, "updated": updated, "removed": removed}


def key_url(key):
    return f"{ORIGIN}/{key}.txt"


def live_deployment(key, fetch):
    """Read the key file as a search engine would. The site adds the ID of the deployment serving it."""
    status, headers, proof = fetch(key_url(key))
    if status != 200 or proof.strip() != key:
        raise ReleaseError(f"The site does not serve the IndexNow key file (HTTP {status}). "
                           "Set the same key in Vercel and GitHub, then redeploy.")
    deployment = headers.get("X-Shotexa-Deployment") or ""
    if not DEPLOYMENT.fullmatch(deployment):
        raise ReleaseError("The site did not report its deployment ID. "
                           "Turn on system environment variables in the Vercel project.")
    return deployment


def retry_delay(header, attempt):
    if not header:
        return 2 ** attempt
    if header.isdecimal():
        return int(header)
    try:
        timestamp = parsedate_to_datetime(header)
        return max(0, (timestamp - dt.datetime.now(dt.timezone.utc)).total_seconds())
    except (TypeError, ValueError, OverflowError):
        return 2 ** attempt


def log(event, **detail):
    print(json.dumps({"event": event, **detail}, sort_keys=True), flush=True)


def submit(urls, key, verify_active, fetch=request, sleep=time.sleep):
    body = json.dumps({"host": HOST, "key": key, "keyLocation": key_url(key), "urlList": urls}).encode()
    for attempt in range(1, 4):
        verify_active()
        try:
            status, headers, _ = fetch(ENDPOINT, headers={"Content-Type": "application/json; charset=utf-8"}, body=body)
        except (URLError, TimeoutError, ConnectionError):
            status, headers = None, {}
        log("indexnow_response", attempt=attempt, status=status, urls=len(urls))
        if status in (200, 202):
            return "received" if status == 200 else "key-validation-pending"
        if status is not None and status != 429 and not 500 <= status <= 599:
            raise ReleaseError(f"IndexNow rejected this batch (HTTP {status})")
        delay = retry_delay(headers.get("Retry-After"), attempt)
        if attempt == 3 or delay > 60:
            break
        sleep(delay)
    raise ReleaseError("IndexNow retry budget exhausted. The saved baseline was preserved.")


def read_state(path):
    state = json.loads(path.read_text(encoding="utf-8"))
    pages = state.get("pages")
    if (state.get("version") != 1 or not isinstance(pages, dict) or ORIGIN not in pages or
            len(pages) > 10_000 or any(canonical(url) != url for url in pages)):
        raise ReleaseError("Invalid stored production snapshot")
    for entry in pages.values():
        if (not isinstance(entry, dict) or set(entry) != {"digest", "lastmod"} or
                not re.fullmatch(r"[a-f0-9]{64}", str(entry["digest"])) or
                not (entry["lastmod"] is None or isinstance(entry["lastmod"], str))):
            raise ReleaseError("Invalid stored page fingerprint")
    return pages


def run(mode, deployment_id, baseline, output, env, fetch=request, sleep=time.sleep):
    if mode == "submit" and env.get("INDEXNOW_ENABLED") != "true":
        # Every promotion triggers this workflow. Until the owner turns it on, that is not an error.
        log("indexnow_disabled", contacted_search_engines=False)
        print("::notice::IndexNow is switched off, so nothing was checked or sent. "
              "Set SHOTEXA_INDEXNOW_ENABLED to true to turn it on.")
        return "disabled"
    if not DEPLOYMENT.fullmatch(deployment_id):
        raise ReleaseError("Expected an explicit Vercel deployment ID")
    key = env.get("INDEXNOW_KEY", "")
    if not KEY.fullmatch(key):
        raise ReleaseError("Missing or invalid IndexNow key configuration")

    def verify_active():
        if live_deployment(key, fetch) != deployment_id:
            raise ReleaseError("The triggering deployment is not active on shotexa.com")

    # The promotion event can arrive moments before the domain switches.
    for wait in (10, 20, 30, 0):
        if not wait or live_deployment(key, fetch) == deployment_id:
            break
        sleep(wait)
    verify_active()
    if mode == "seed" and baseline.exists():
        raise ReleaseError("A production baseline is already present")
    if mode == "dry-run" and not baseline.exists():
        raise ReleaseError("No production baseline available to compare with")
    pages = snapshot(fetch)
    if not baseline.exists():
        # Nothing to compare with: first run, or the saved copy expired. Announcing every page would
        # resubmit unchanged ones, so record today's pages and start from the next change.
        verify_active()
        result = "seeded"
    else:
        delta = changes(read_state(baseline), pages, fetch)
        urls = sorted({url for group in delta.values() for url in group})
        if len(urls) > 10_000:
            raise ReleaseError("URL changes exceed one supported IndexNow batch")
        verify_active()
        log("indexnow_plan", deployment=deployment_id, mode=mode, **delta)
        if mode == "dry-run":
            return "dry-run"
        result = submit(urls, key, verify_active, fetch, sleep) if urls else "no-changes"
    output.write_text(json.dumps({"version": 1, "deployment": deployment_id, "pages": pages},
                                 indent=2) + "\n", encoding="utf-8")
    log("indexnow_state", deployment=deployment_id, result=result, pages=len(pages))
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=["seed", "dry-run", "submit"])
    parser.add_argument("--deployment", required=True)
    parser.add_argument("--baseline", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    try:
        run(args.mode, args.deployment, args.baseline, args.output, os.environ)
    except (ReleaseError, ValueError, ElementTree.ParseError, OSError) as error:
        print(f"IndexNow stopped ({type(error).__name__}): " +
              (str(error) if isinstance(error, ReleaseError) else "inspect the release inputs and connectivity"),
              file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
