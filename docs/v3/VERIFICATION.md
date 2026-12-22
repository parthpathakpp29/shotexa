# Shotexa V3 implementation and verification

> **Status, 22 December 2026:** the results below describe the original V3 candidate before remediation. Later corrections and constraints are in [OWNER-DECISIONS.md](OWNER-DECISIONS.md), and the results for the remediated commit are in the remediation report kept outside this repository. Production stays NO-GO while [PHYSICAL-ACCEPTANCE.md](PHYSICAL-ACCEPTANCE.md) is open.

The local candidate is in `D:\shotexa\.v3-candidate` on `codex/shotexa-v3`, based on `44bfd706e4b50ac451e10bd7ab1840d2edd46c4b`. This base includes the previous screenshot, Design Studio and Wedding Studio workflows. The original checkout still reports its 225 existing dirty entries when the new candidate directory is excluded. The preview is bound to localhost and built with `SHOTEXA_NOINDEX=1`.

## Implemented routes

| Route | Working flow |
| --- | --- |
| `/image-resizer` | Batch resize by pixels, percentage or physical units. Original or custom aspect lock, fit, padded fill, crop and stretch. Photo, signature, document and social presets, bounded quality and optional dimension search, checked byte ranges, comparison, single and ZIP downloads. JPEG and PNG carry selected print density. |
| `/compress-pdf` | Batch structure optimization and opt-in recompression of eligible embedded JPEGs. First-page previews, actual before and after sizes, reduction, target presets and custom maximum, cancellation and individual or ZIP exports. |
| `/jpg-to-pdf` | One photo per page with draggable and keyboard-accessible ordering, rotation, previews, A4/A3/Letter/original/custom sizes, margins, crop and fit options, grayscale enhancement, JPEG quality and optional local English OCR. An in-tab action opens the result in the PDF compressor. |
| `/merge-pdf` | Review individual pages, reorder or remove them, then build a PDF in selection order. Direct transfer to compression uses tab memory. |
| `/qr-code-generator` | Static website, text, Wi-Fi, email, phone, SMS, WhatsApp, contact and UPI data. Contrast guard, styles, logos, four-module quiet zone, raster decode check, PNG, SVG and PDF. CSV batch, ZIP and printable sheets. |
| `/qr-code-scanner` | Scan a photo or screenshot, or explicitly request the camera. Inspect text and the hostname of web links. Copy when needed. |
| `/heic-to-jpg` | Native-decoder conversion of supported SDR HEIC stills to JPEG, PNG or WebP, with quality, actual bytes and dimensions, preview and batch ZIP. |
| `/about` and `/contact` | First-party browser-processing documentation and a contact route that activates with an owner-configured address. |

The application keeps the older format and screenshot-specific routes. The homepage, directory, navigation and footer link the expanded toolbox. A contextual link between Screenshot to PDF and JPG to PDF explains which tool fits a long capture or individual photos.

The [architecture audit](AUDIT.md), [competitor research](COMPETITIVE-RESEARCH.md), [keyword mapping, GEO guidance and release checklist](DISCOVERY-AND-RELEASE.md), and [dependency review](DEPENDENCIES.md) cover the supporting decisions and the owner’s Search Console and Bing steps.

## File and privacy checks

- A seeded, transparent PNG batch was downloaded as a ZIP and decoded to verify actual dimensions and transparency. The target-size test checks the displayed result against the downloaded byte count.
- Downloaded PDFs were reopened with pdf-lib and PDF.js. Tests verify exact A3 page geometry, selected page order and extractable text after merging and compression. The compatible JPEG test requires the exported file to save over 20% of its input bytes while the searchable text layer remains accessible.
- The photographed English text test runs OCR, downloads the PDF and checks recognized text in an independent reader. The image and OCR tests recorded only same-origin GET or HEAD requests while processing. The production analytics implementation retains existing consent and UTM gates. Events carry fixed labels and allowlisted route data.
- The QR workflow validates generated pixels with jsQR and tests the resulting PNG with a separate reader from the `qr` package. Browser tests inspect the SVG, printed PDF, ZIP contents and scan result. A simulated permission denial verifies the camera is requested only after an action.
- The HEIC preflight test uses the repository’s CC0 chart and tests a malformed file and a sequence header. Windows browsers exercised the unsupported-decoder UI. Successful native HEIC conversion, orientation and color handling need physical Apple Safari verification.
- Licensed QR decoder and encoder text files ship in `public/licenses`. PDF.js standard-font substitutes and their license texts are served under a versioned local asset path. The browser loads PDF, QR and OCR engines when their workflows need them.
- The npm production audit reported one inherited moderate advisory for `semver` under `sharp`. Its highest reported severity was moderate. [npm advisory](https://github.com/advisories/GHSA-rfgr-cjwv-66j6)

## Automated and browser verification

| Check | Result |
| --- | --- |
| Baseline unit suite | 1,041 passed in 91 files. |
| V3 unit suite | 1,052 passed in 92 files. |
| Production build | Next.js 16.4.6 compiled, type-checked and generated 74 of 74 static entries with preview indexing disabled. |
| V3 browser suite | Initial completed matrix recorded 30 passes and 3 failures in WebKit. Chromium and Firefox passed all 11 workflows each. |
| Final focused browser and SEO retests | 11 passed, including the three affected WebKit workflows and canonical checks in Chromium and WebKit. Retests used the rebuilt candidate. |
| Existing workflow regressions | The Chromium run recorded 35 passes, one capture-only skip and one stale canonical-count assertion. The updated canonical assertion passed on the final build. |
| Accessibility and viewport layout | axe reported zero WCAG 2.0 and 2.1 A/AA violations on the seven utility pages at 390 px. Browser checks covered 390, 768 and 1,440 px and captured screenshots. This evidence covers automated checks and viewport layouts. |
| Canonical crawl | 60 of 60 sitemap URLs returned HTTP 200. The SEO test checked the route list, JSON-LD, canonical URLs and existing Wedding social images. |
| Changed-file lint | No errors or warnings in the final changed-code check. |

The WebKit fixes prevent early input before the workspace is interactive and make the cancellation test wait on a real pending engine load. The PDF retest waits for output validation to finish. The remaining workflows retain their evidence from the completed matrix. Desktop Playwright WebKit and Firefox are engine coverage on Windows.

Evidence is stored in the local `tmp/v3` directory. See [final unit log](../../tmp/v3/delivery-unit.log), [production build](../../tmp/v3/verified-release-build.log), [browser matrix](../../tmp/v3/e2e-verified.log), [focused retests](../../tmp/v3/e2e-release-rechecks.log), [existing workflow tests](../../tmp/v3/regression.log), and [browser audit data](../../tmp/v3/final-browser-audit.json).

## Performance comparison

Headless Chromium 153.0.8010.12 exercised the prior local release build and the final candidate on the same Windows host. Each row is the median of three fresh navigations per build. The script opened the tools menu and closed it with Escape. The INP column is the largest event-timing sample from those interactions per navigation. JS transfer includes script responses during the scripted visit. These are local lab observations.

| Route | Viewport | LCP (ms) | CLS | Lab INP sample (ms) | JS transfer (KB) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Homepage | 390 px | 456 → 416 | 0.00750 → 0.00089 | 128 → 144 | 271.7 → 273.4 |
| Homepage | 1,440 px | 496 → 384 | 0.00065 → 0.00079 | 48 → 56 | 321.6 → 323.6 |
| Tool directory | 390 px | 268 → 272 | 0 → 0 | 96 → 112 | 376.5 → 397.1 |
| Tool directory | 1,440 px | 312 → 304 | 0.00012 → 0.00012 | 56 → 72 | 436.0 → 429.4 |
| Compress Screenshot | 390 px | 300 → 276 | 0.00693 → 0.00693 | 88 → 96 | 302.1 → 295.0 |
| Compress Screenshot | 1,440 px | 300 → 320 | 0.00055 → 0.00046 | 40 → 56 | 361.6 → 354.9 |

The navigation interaction medians were 8–16 ms slower across the sampled routes, and the mobile directory transferred 20.5 KB more JavaScript. The six LCP comparisons ranged from 112 ms faster to 20 ms slower. Assess these changes on representative phones before promoting the candidate.

In Chromium’s iPhone 13 emulation at 390 × 664 px, the 20 KB preset with smaller dimensions enabled converted a 537,127-byte synthetic PNG to a 253 × 169 JPEG of 19,859 bytes in all three runs. The median time from the resize click to the reported result was 469 ms, with samples of 371, 469 and 1,034 ms. This used an unthrottled Windows host. [Measurements](../../tmp/v3/mobile-resize-lab.json) · [Result screenshot](../../tmp/v3/mobile-resize-result.png)

## Remaining release checks and constraints

- Run the native HEIC chart and a rotated HEIC photo on supported iPhone, iPad and macOS Safari. Verify printed QR samples with physical readers and test actual camera preview and cleanup on iOS and Android. The current results are browser-engine and viewport evidence.
- File-size targets are measured constraints. The encoder may miss a target. The PDF compressor only recompresses compatible JPEG streams and preserves the smaller of acceptable results. Protected PDFs are refused. Merged files may lose document-level outlines and internal destinations.
- The browser uses per-file, decoded-pixel and cumulative byte limits. The image batch accepts up to 12 sources and the PDF compressor accepts up to eight PDFs. PDF tools cap documents at 80 pages and the photo workspace accepts up to 24 images. The HEIC workflow accepts conservative 8-bit stills on platforms that decode them.
- Field Core Web Vitals and organic acquisition require an authorized hosted release and sufficient real-user data. Configure the approved contact inbox and review the search dashboards as described in the release checklist.
