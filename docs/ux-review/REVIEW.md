# Shotexa UX refinement candidate

The local candidate starts from the unified Design Studio release `70aacc7e1c7bda1f29f9d4b3eebd11f363824e91`. The branch is `codex/shotexa-ux-refinement`. The review server binds to `127.0.0.1:3272` and uses the existing noindex mode.

## Findings and changes

| Area | Production finding | Candidate change |
| --- | --- | --- |
| Shared header | Tools used a different line box from the adjacent links. Its centre sat 2 px lower at the sampled desktop widths. The open disclosure presented ordinary links as a command menu. | Links and the disclosure share a 44 px layout. The disclosure uses standard navigation links, visible section states and Escape focus return. The mobile sheet exposes the main destinations first. A skip link moves focus to page content. |
| Tool discovery and intake | The homepage and shared tool landing presented the paste hint above the upload action. Tool cards repeated the Available badge and tools were easy to miss in the long list. | Upload and sample actions lead. Paste and drop help sit beneath them. Tool pages use a shorter breadcrumb and upload stack. The directory links to its groups and removes repeated availability badges. |
| Studio discovery | The homepage gave Wedding Studio a standalone text block and left seasonal collections in the header or footer. | A Design Studio entry appears next to the main homepage journey. Collection cards use the original gallery previews and link directly to Wedding Studio, Christmas and New Year. The server supplies their responsive image sources and the browser loads the images as needed. |
| Wedding browsing | The main invitation CTA jumped straight to the editor. The artwork selection was visible only as copy and border treatments. | The primary action opens the gallery, with an explicit shortcut to the editor. Gallery selections expose pressed state, and seasonal cards show a check for the design in the editor. Existing category filters and preview dialogs remain part of the journey. |
| Shared template editor | The seasonal pages mounted the Wedding editor under a different CSS module scope. Some template-selector, fieldset and form styles therefore only applied on Wedding pages. Near 1024 px, the desktop preview and export columns competed for space. | The controls now scope styles to the shared editor. Seasonal collections get a full-width template strip and matching form controls. The wider three-column presentation starts at 1120 px. Mobile jump targets can receive keyboard focus. |
| Footer and consent | Footer tool groups and supporting links began on different baselines. The consent panel occupied much of the 390 px first visit. | The footer groups align beneath a single brand row. The consent panel uses shorter copy and keeps both choices visually equal. The underlying consent handlers and policy remain in place. |
| Comparison tables | The home privacy table and three converter comparisons were scrollable on phones but axe flagged the regions as unreachable by keyboard. | The shared table wrapper provides a named, focusable scroll region and a narrow-screen instruction. Existing column and row semantics are preserved. |
| Workflows | The first workflow card sat below a tall introduction on a narrow screen. | Reduced top spacing and shortened the lead so the task choices begin earlier. |

## Design references

- Linear groups destinations behind clear navigation and keeps a distinct action at the end of the header. Raycast's extension directory demonstrates concise labels and keyboard-first discovery. Shotexa applies these ideas to its own groups, palette and typography. [Linear](https://linear.app/) · [Raycast](https://www.raycast.com/)
- Figma, Canva and Adobe Express organise templates by purpose and use artwork to support selection. Shotexa surfaces its current collections and retains the original local editor and artwork. [Figma templates](https://www.figma.com/templates/) · [Canva templates](https://www.canva.com/templates/) · [Adobe Express templates](https://www.adobe.com/express/templates)
- Photopea puts entry to the editor and local processing up front. Xnapper uses output-oriented labels for editing workflows. Shotexa gives file choice priority and keeps secondary input help nearby. [Photopea](https://www.photopea.com/) · [Xnapper](https://xnapper.com/)

## Reproduce the route audit

Start the production build with `SHOTEXA_NOINDEX=1` and bind it to `127.0.0.1:3272`. Run `node scripts/ux-review.mjs http://127.0.0.1:3272 tmp/ux-review/candidate`. The script reads the sitemap and records viewport screenshots, console exceptions, header alignment and metadata. Set `SHOTEXA_AXE_PATH` to a local axe-core script to include accessibility scans at 390 and 1440 px. The PNG files and route manifests are in `tmp/ux-review/`.

The indexability check for the local build is `python scripts/seo/verify.py --origin http://127.0.0.1:3272 --preview --expected-count 52`.

## Verification results

The [visual review](../../tmp/ux-review/review.html) has the page-by-page audit, all requested viewport widths, before-and-after examples and links to the browser logs.

| Check | Result |
| --- | --- |
| Unit tests | 1,041 passed across 91 files. |
| Build and static checks | Next.js production build, TypeScript, ESLint and the existing HEIC release check passed. |
| Site routes | 468 screenshots across 52 routes at 320, 375, 390, 768, 1024, 1280, 1366, 1440 and 1920 CSS px. The layout probe found zero viewport overflow, clipped controls or browser exceptions. Production title, description, canonical and JSON-LD matched across all 52 routes. The noindex verifier ran 260 crawler checks. |
| Automated accessibility | 104 axe scans reported zero violations. The report preserves 24 inconclusive check entries for contrast and the existing product-demo video's captions. |
| Navigation and comparison tables | The focused Chromium and WebKit run passed the keyboard disclosure, mobile sheet, internal navigation, scrollable tables and Studio landing checks. Chromium's actual browser zoom was checked at 100%, 125%, 150% and 200%. |
| Tool journeys | The broad run passed 53 of 54 checks, including screenshot stitching, OCR, searchable PDF, SVG and raster conversion, Compare, data extraction, background removal, safe sharing, batch ZIPs and cross-tool workflows. Its remaining Chromium check flagged seven interface fonts as processing assets. The corrected guard identified those exact same-origin UI fonts and passed in both engines while retaining the 260 KiB initial JavaScript budget and processing-engine exclusions. |
| Template editing and exports | Ten Wedding editing checks passed across Chromium and WebKit. Seasonal tests exercised all 12 designs in English and Hindi plus mobile photo, logo and crop edits. All 72 preview assets are present. The Rangrez, Christmas Magic and New Year Memories PNGs matched production byte for byte at 1500 × 2100. |
| Analytics choices | Six checks passed against a separate production-mode loopback build with mocked collectors. They covered Google rejection, later revocation and the independent Vercel opt-out. The 390 px first-visit panel measured about 51 px shorter. |
| Loading | Initial homepage JavaScript was 250.6 KiB gzip in the production measurement and on the candidate with server-rendered discovery images. The homepage engine-loading guard passed in Chromium and WebKit during the focused regression run. |

The automated accessibility scan covers the default landing state at 390 and 1440 px. Focused keyboard and mobile interaction tests exercised the menus, tables, template chooser, preview dialog and editor controls. Device coverage uses browser emulation and the desktop engines. Performance evidence uses local browser and bundle checks. Production field vitals and physical devices were outside this local verification.
