# Shotexa V3 owner decisions and release constraints

Recorded 22 December 2026. The owner approved these decisions for the controlled remediation of the preserved V3 candidate.

| Decision | Effect |
| --- | --- |
| V3 scope approved | Image Resizer, Compress PDF, JPG to PDF, Merge PDF, QR Code Generator, QR Code Scanner, HEIC Converter, About and the conditional Contact page. This supersedes the V1 exclusions of HEIC, generic PDF tools and generic image tools for these pages only. It does not approve additional features. |
| HEIC colour and size | Approved 24 December 2026: standard iPhone Display P3 photos up to 24 MP convert in the browser with their colour profile. The shared limit is 24.5 million pixels. 48 MP support is deferred. WebP is offered only where the browser can create it. |
| HEIC decoding stays native | The browser's own decoder is the only approved path. No bundled HEIC/HEVC decoder may ship until the [distribution review](../v2.1/HEIC-LICENSE-RELEASE.md) is resolved. |
| Decoder build guard restored | `postbuild` runs `scripts/check-heic-decoder.mjs`, which fails the build if a restricted decoder package, file or compiled signature appears. It replaces the V2.1 script, which also rejected the route name itself. |
| PDF batches are transactional | JPG to PDF and Merge PDF refuse a whole new selection when one file is invalid, name that file, and keep existing pages. |
| Scroll-zoom fix approved, 23 December 2026 | The shared zoom hook, `src/lib/use-viewport.ts`, could ignore the scroll wheel until the tool was reopened if it re-rendered before the queued frame. The defect predates V3. |
| Region-selection fix approved, 23 December 2026 | Screenshot to Data saved the last drawn box instead of the release position, so a drag that ended before a redraw lost or shortened the selection. The defect predates V3. |
| Deferred to a maintenance phase, 23 December 2026 | The Wedding occasion resetting if changed before the page finishes loading, and singular wording such as "1 pages". |
| Prefetch optimisation deferred | The mobile directory transfer finding is optional and is not part of this candidate. |

## Constraints for a V3 release

- `/heic-to-jpg` is public. `/heic-to-png`, `/share`, `/share/manage` and `/spikes/*` stay unavailable in production builds.
- `/contact` returns 404 and is absent from navigation and the sitemap until the owner approves a monitored address in `NEXT_PUBLIC_SHOTEXA_SUPPORT_EMAIL`. Without it the sitemap has 60 URLs, including all 52 from the previous release.
- An empty maximum size means no limit. Every other entry must be a number of at least one byte, and the result is checked against the encoded file.
- Filenames shown in error messages stay on screen. They must not reach analytics, logs, URLs or external services.
- `.github/release-manifest.json` records committed Git object bytes. Generate it from the commit with `scripts/release/write-manifest.py`, never from Windows working files.
- Physical checks in [PHYSICAL-ACCEPTANCE.md](PHYSICAL-ACCEPTANCE.md) remain mandatory before production. Push, merge, deployment and publication each need separate owner approval.
