"""Exercise the release automation without any network requests."""
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import Mock
from urllib.error import URLError

from indexnow import ENDPOINT, ORIGIN, Page, ReleaseError, changes, key_url, run, sitemap_entries, snapshot, submit

RELEASE = "dpl_candidate123"
KEY = "test-Batch3-key"
ENV = {"INDEXNOW_ENABLED": "true", "INDEXNOW_KEY": KEY}


def xml(entries):
    return ('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
            ''.join(f"<url><loc>{url}</loc></url>" for url in entries) + "</urlset>")


def html(url, name="Example", js="release-A", body="Material content", index="index, follow"):
    return (f'<title>{name}</title><meta name="description" content="{name} summary">'
            f'<meta name="robots" content="{index}"><link rel="canonical" href="{url}">'
            f'<main><h1>{name}</h1><p>{body}</p><script>{js}</script></main>')


class IndexNowTest(unittest.TestCase):
    def setUp(self):
        self.active = RELEASE
        self.posts = []
        self.script = "release-A"
        self.removed_status = 410
        self.routes = {ORIGIN: "Old home", ORIGIN + "/old": "Old route"}
        self.responses = [(200, {})]
        self.key_file = KEY
        self.headers = {"Content-Type": "text/html"}
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.baseline = self.root / "state.json"
        self.next_state = self.root / "next.json"
        self.sleep = Mock()

    def fetch(self, url, *, headers=None, body=None):
        if url == ENDPOINT:
            self.posts.append(json.loads(body))
            status = self.responses.pop(0)
            if isinstance(status, Exception):
                raise status
            return *status, ""
        if url == key_url(KEY):
            return 200, {"X-Shotexa-Deployment": self.active}, self.key_file
        if url == ORIGIN + "/sitemap.xml":
            return 200, {}, xml(self.routes)
        if url in self.routes:
            return 200, self.headers, html(url, name=self.routes[url], js=self.script)
        return self.removed_status, {}, ""

    def seed(self):
        self.assertEqual(run("seed", RELEASE, self.next_state, self.baseline, ENV, self.fetch, self.sleep), "seeded")

    def test_canonical_and_privacy_boundary(self):
        routes = [ORIGIN, ORIGIN + "/", ORIGIN + "/compress", ORIGIN + "/compress",
                  ORIGIN + "/compress?utm=1", ORIGIN + "/compress#fragment", ORIGIN + "/compress/",
                  ORIGIN + "/share/abc", ORIGIN + "/drafts/abc", ORIGIN + "/workspace",
                  ORIGIN + "/api", ORIGIN + "/spikes", "https://preview.vercel.app/compress",
                  ORIGIN + "/%73hare", "https://www.shotexa.com/compress"]
        self.assertEqual(set(sitemap_entries(xml(routes))), {ORIGIN, ORIGIN + "/compress"})

    def test_semantic_hash_ignores_bundle_changes(self):
        self.assertEqual(Page(html(ORIGIN)).fingerprint(),
                         Page(html(ORIGIN, js="release-B")).fingerprint())
        self.assertNotEqual(Page(html(ORIGIN)).fingerprint(),
                            Page(html(ORIGIN, body="Significant correction")).fingerprint())

    def test_seed_dry_run_submit_and_duplicate_activation(self):
        self.seed()
        self.routes = {ORIGIN: "Updated home", ORIGIN + "/new": "New route"}
        self.assertEqual(run("dry-run", RELEASE, self.baseline, self.next_state, ENV, self.fetch), "dry-run")
        self.assertFalse(self.next_state.exists())
        self.assertEqual(self.posts, [])
        self.assertEqual(run("submit", RELEASE, self.baseline, self.next_state, ENV, self.fetch), "received")
        self.assertEqual(len(self.posts), 1)
        self.assertEqual(self.posts[0], {"host": "shotexa.com", "key": KEY, "keyLocation": ORIGIN + "/" + KEY + ".txt",
                                         "urlList": [ORIGIN, ORIGIN + "/new", ORIGIN + "/old"]})
        self.assertEqual(run("submit", RELEASE, self.next_state, self.baseline, ENV, self.fetch), "no-changes")
        self.assertEqual(len(self.posts), 1)

    def test_switched_off_promotions_succeed_without_any_request(self):
        fetch = Mock()
        for env in ({}, {"INDEXNOW_KEY": KEY}, {**ENV, "INDEXNOW_ENABLED": "false"}):
            self.assertEqual(run("submit", RELEASE, self.baseline, self.next_state, env, fetch), "disabled")
        fetch.assert_not_called()
        self.assertFalse(self.next_state.exists())

    def test_first_run_records_pages_without_announcing_them(self):
        self.assertEqual(run("submit", RELEASE, self.baseline, self.next_state, ENV, self.fetch), "seeded")
        self.assertEqual(self.posts, [])
        self.assertEqual(run("submit", RELEASE, self.next_state, self.baseline, ENV, self.fetch), "no-changes")
        self.assertEqual(self.posts, [])
        with self.assertRaisesRegex(ReleaseError, "No production baseline"):
            run("dry-run", RELEASE, self.root / "absent.json", self.root / "unused.json", ENV, self.fetch)

    def test_stale_event_is_rejected_after_waiting_for_the_domain(self):
        self.active = "dpl_preview"
        with self.assertRaisesRegex(ReleaseError, "not active"):
            run("submit", RELEASE, self.baseline, self.next_state, ENV, self.fetch, self.sleep)
        self.assertEqual([call.args[0] for call in self.sleep.call_args_list], [10, 20, 30])

        def switch(_):
            self.active = RELEASE
        self.assertEqual(run("submit", RELEASE, self.baseline, self.next_state, ENV, self.fetch, switch), "seeded")
        self.assertEqual(self.posts, [])

    def test_missing_deployment_id_or_key_stops_an_enabled_run(self):
        self.active = ""
        with self.assertRaisesRegex(ReleaseError, "deployment ID"):
            run("submit", RELEASE, self.baseline, self.next_state, ENV, self.fetch)
        with self.assertRaisesRegex(ReleaseError, "key configuration"):
            run("submit", RELEASE, self.baseline, self.next_state, {"INDEXNOW_ENABLED": "true"}, self.fetch)

    def test_alias_change_during_scan_prevents_post(self):
        self.seed()
        self.routes[ORIGIN] = "Different"

        def fetch(url, **kwargs):
            if url == ORIGIN:
                self.active = "dpl_superseded"
            return self.fetch(url, **kwargs)

        with self.assertRaisesRegex(ReleaseError, "not active"):
            run("submit", RELEASE, self.baseline, self.next_state, ENV, fetch)
        self.assertEqual(self.posts, [])

    def test_removal_requires_live_evidence(self):
        self.seed()
        del self.routes[ORIGIN + "/old"]
        self.removed_status = 200
        with self.assertRaisesRegex(ReleaseError, "Cannot confirm removal"):
            run("submit", RELEASE, self.baseline, self.next_state, ENV, self.fetch)
        self.assertEqual(self.posts, [])
        self.assertEqual(changes({ORIGIN + "/old": {}}, {ORIGIN: {}},
                                 lambda _: (308, {"Location": "/"}, ""))["removed"], [ORIGIN + "/old"])

    def test_noindex_and_private_canonical_are_rejected(self):
        def fetch(url):
            if url.endswith("sitemap.xml"):
                return self.fetch(url)
            return 200, self.headers, html(ORIGIN + "/share/1", index="noindex")
        with self.assertRaisesRegex(ReleaseError, "public indexable"):
            snapshot(fetch)

    def test_retry_then_accept_with_pending_key_validation(self):
        self.responses = [(429, {"Retry-After": "3"}), URLError("offline"), (202, {})]
        guard = Mock()
        outcome = submit([ORIGIN], KEY, guard, self.fetch, self.sleep)
        self.assertEqual(outcome, "key-validation-pending")
        self.assertEqual(guard.call_count, 3)
        self.assertEqual([call.args[0] for call in self.sleep.call_args_list], [3, 4])

    def test_permanent_failure_long_retry_and_retry_budget(self):
        for responses, expected_count in [([(403, {})], 1), ([(429, {"Retry-After": "500"})], 1),
                                          ([(503, {}), (503, {}), (503, {})], 3)]:
            self.posts.clear()
            self.responses = responses
            with self.assertRaises(ReleaseError):
                submit([ORIGIN], KEY, Mock(), self.fetch, self.sleep)
            self.assertEqual(len(self.posts), expected_count)

    def test_invalid_key_proof_keeps_previous_snapshot(self):
        self.seed()
        self.routes[ORIGIN] = "Different"
        self.key_file = "wrong"
        with self.assertRaisesRegex(ReleaseError, "key file"):
            run("submit", RELEASE, self.baseline, self.next_state, ENV, self.fetch)
        self.assertEqual(self.posts, [])
        self.assertFalse(self.next_state.exists())
