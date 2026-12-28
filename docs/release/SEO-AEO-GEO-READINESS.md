# Shotexa SEO, AEO and GEO production readiness

**Scope** Batches 1–3 of the December 7 audit. Candidate `codex/shotexa-seo-batch-1` is based on `a778e563fd7e69315e4215c64ce5d2727389a6d6`. The work remains local. Production activation and live IndexNow notifications require approval.

## Evidence by batch

| Batch | Results | Limits |
| --- | --- | --- |
| 1 | Local processing and review wording, AA contrast fixes, deduplicated WOFF2, responsive Wedding previews, smaller homepage poster and earlier consent paint. In the prior cold mobile lab test, homepage LCP moved 7.16 s to 6.08 s and Wedding invitation LCP moved 8.89 s to 5.41 s. Wedding hero transfer moved approximately 605 KB to 55 KB. Matched Hindi and English sample PNGs retained their pixel hashes. | Two cold runs per route in a Chrome lab profile. Consent remained the largest-contentful element on five of six sampled routes. |
| 2 | All 43 canonical pages gained rendered JSON-LD. The crawl identified 30 WebApplication and 26 BreadcrumbList entities, plus homepage WebSite and Organization. Revised 11 titles and 15 descriptions, added seven contextual page-to-page targets and four 1200 × 630 Wedding social cards, and improved eight older comparison pages. | Older pages were selected by age and relevance. URL-level index coverage was unavailable. The resulting median raw HTML increase was 3.5 KB. |
| 3 | Production promotion trigger, canonical change detection, release snapshots, duplicate suppression, ownership proof, bounded retries and dry-run. The sitemap records source-backed dates on 18 pages with reviewed December 11 editorial revisions. | Owner settings and hosted event delivery require verification. The remaining 25 URLs omit unknown dates. |

Batch 2 recorded 1,037 passing unit tests, ESLint, TypeScript, a production build and the no-HEIC check. Its focused browser run passed 47/48. The remaining test had classified the existing WOFF2 transfers as engine downloads, and the corrected check passed in both browsers. All eight Chromium/WebKit Wedding checks passed across the 28-template catalog, local photo handling and bilingual PNG, JPG and exact-size PDF exports. The original WebKit watermark test passed 10 consecutive Batch 1 runs, six consecutive Batch 2 runs and the final regression run. The earlier intermittent failure's cause remains unconfirmed.

The 18 dates describe reviewed material source edits to the six priority tool pages, all four Wedding pages and eight comparison pages. Advance a date only when the page has a significant new edit, such as a revised answer, links or structured data. Leave unknown dates out. The sitemap does not use the build clock or arbitrary file modification times. [Google sitemap guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)

## Batch 3 verification

- The read-only audit checked all 43 URLs on the published site and local production build. Each also passed 215 crawler-user-agent page checks across Googlebot, Bingbot, OAI-SearchBot, ChatGPT-User and GPTBot. The published robots rules and candidate rules matched. The candidate verified SEO metadata, self-canonicals and structured data across all 43 pages, including all four Wedding social previews.
- Compared fresh published fingerprints with the local candidate under mocked activation. The dry run found 43 updated URLs and zero additions or removals. All 43 gain JSON-LD. The dry run made no IndexNow submissions and wrote no accepted release state.
- The compiled proof route served the synthetic key as plain text for the canonical host in a local production runtime. An alternate host, a query variant and the local Preview runtime returned 404.
- Passed 11 offline release automation tests and 34 focused Vitest checks, including ownership and sitemap tests. TypeScript, changed-file ESLint, workflow YAML and shell syntax, the production build and its no-HEIC check passed. All 57 files changed by Batches 1–2 matched their saved pre-Batch 3 hashes.

## IndexNow operation

**State on 28 December 2026: switched off.** Nothing has ever been sent. The workflow used to fail after every promotion because it needed a Vercel token that was never set. While it is off it now ends successfully with a notice and contacts nobody.

When a production deployment is promoted, the workflow reads the key file from the live site. That file must contain the key, and its `X-Shotexa-Deployment` header must match the promoted deployment, so no Vercel token is needed. It then compares the public pages in the sitemap with the pages recorded at the last accepted run and sends only pages that were added, changed or removed.

- **Key file.** It is served at `https://shotexa.com/<key>.txt`, as the protocol describes. The protocol asks owners to share the key and its address only with search engines, so do not put it in the repository, logs or documents. Every other address, host and preview returns 404.
- **No duplicates.** The comparison ignores build output, so a release that changes no page text, links, images or metadata sends nothing. Runs cannot overlap. The first run, and a run after the saved copy expires (90 days), records the pages and sends nothing. Search engines still find changes through the sitemap.
- **Errors.** 200 means received, 202 means received while the key is being checked. 400, 403 and 422 stop the run. 429, server errors and network failures are retried twice, respecting `Retry-After`. The saved copy only advances after an accepted run.
- **Limits.** Google does not take part in IndexNow. Receipt does not mean a page is indexed.

[IndexNow protocol](https://www.indexnow.org/documentation) · [IndexNow FAQ](https://www.indexnow.org/faq) · [Vercel promotion events](https://vercel.com/docs/git/vercel-for-github#repository-dispatch-events)

### Switching it on, after approval

1. In Vercel, add `INDEXNOW_KEY` for Production only: 32 or more random letters and digits. Check that system environment variables are exposed to the project.
2. In GitHub, open the `production-indexnow` environment and add the same value as the secret `SHOTEXA_INDEXNOW_KEY`. Leave `SHOTEXA_INDEXNOW_ENABLED` unset.
3. Deploy and promote. Open `https://shotexa.com/<key>.txt` and check that it shows the key.
4. Run the workflow by hand in `seed` mode with the live deployment ID. This records today's pages and sends nothing.
5. Run it in `dry-run` mode and check that the plan is empty.
6. Set the environment variable `SHOTEXA_INDEXNOW_ENABLED` to `true`. Later promotions then report their changes. Remove it to stop.

## Prepare after approval

1. Confirm the currently serving Vercel deployment ID and known-good rollback target. Record both with the approved candidate SHA. Do not use a historical deployment ID without rechecking the alias.
2. Review and stage the exact scope in a clean release checkout. Refresh `.github/release-manifest.json` against the exact staged blobs before the approved release commit. The existing verification script checks committed blobs and their inventory. Rerun the existing release workflow on that commit. Keep the original development checkout and its changes outside this step.
3. Confirm the Vercel project’s GitHub dispatch linkage and that staged builds hold domain assignment. Put the workflow on the default branch using the approved staging procedure before capturing the baseline. Verify that publishing the workflow will not activate a candidate ahead of the promotion gate. If the integration does not dispatch events for the approved CLI path, use the manual reconciliation in step 7.
4. IndexNow stays off unless its own steps above are approved.
5. Stage the approved build with `vercel deploy --prod --skip-domain` from the verified checkout and project. Validate the staged deployment ID and SHA, all 43 routes and the production metadata, consent choices, local Safe Share review and a bilingual Wedding export. Check separately that Preview serves crawl restrictions and no key. Retain the existing protection configuration. Promote only the checked Production-target deployment.
6. Confirm production alias and route health after activation. Run `python scripts/seo/verify.py` against the public site.

### Refresh the release source manifest

Run from the approved checkout after staging the reviewed scope, then stage the refreshed manifest with the release. The command reads the Git index, so it reflects Git's normalized content on Windows.

```bash
python - <<'PY'
import hashlib, json, pathlib, subprocess

files = subprocess.check_output(["git", "ls-files", "-z"]).decode().split("\0")
manifest = {
    path: hashlib.sha256(subprocess.check_output(["git", "show", ":" + path])).hexdigest()
    for path in sorted(set(files))
    if path and not path.startswith(".github/")
}
pathlib.Path(".github/release-manifest.json").write_text(
    json.dumps(manifest, indent=2) + "\n", encoding="utf-8"
)
PY
```

## Rollback

- For a production outage, widespread erroneous canonicals or noindex markup, a privacy regression or a critical export failure, disable live IndexNow sends and restore the recorded known-good deployment with `vercel rollback <previous-production-deployment-id>` after authorization. A sender outage alone is handled through workflow recovery.
- Confirm the restored alias and recheck public routes and robots, consent and a representative export. Use `python scripts/seo/verify.py --legacy` for the 43-route pre-Batch 3 baseline. For an older target, verify against that deployment’s recorded inventory. A rollback may lack a promotion dispatch. Compare the restored active ID using manual `dry-run`. Resume notification only after approval and successful ownership proof. A rollback to a release predating the key endpoint cannot send through that endpoint.
- Preserve the last accepted artifact and the failed run logs. If a send failed, fix the cause and reconcile the still-active release. Never substitute the failed snapshot for the last accepted one. [Vercel instant rollback](https://vercel.com/docs/cli/rollback)

## Post-release observations

HTTP checks with crawler user-agent strings establish the observed response and robots rules. They do not prove access from the providers' real IP ranges, discovery or indexing. Production training permissions are still governed by the existing wildcard group. Verify provider traffic in available logs and track owner-verified coverage, impressions and citations separately. Production field Core Web Vitals remain open. [OpenAI crawler purposes](https://developers.openai.com/api/docs/bots) · [Google Search Console](https://search.google.com/search-console/about) · [Bing AI Performance](https://blogs.bing.com/webmaster/2026/2/Introducing-AI-Performance-in-Bing-Webmaster-Tools-Public-Preview/)
