# Shotexa V3 baseline audit

The isolated candidate starts at `44bfd706e4b50ac451e10bd7ab1840d2edd46c4b`. It includes the existing Wedding and Design Studios and their indexable routes. The main checkout had 225 tracked and untracked changes at inspection. The candidate uses local Git objects and a separate working directory.

- App Router uses shared workspace context for screenshot tools. Files live in an in-memory registry. Workers implement image manipulation, OCR, privacy and stitching. V3 tools with other input types use local job state and the shared route, education, navigation, analytics, encoding and archive infrastructure.
- Current tools cover stitch, combine, beautify, compare, edit, annotate, split, blur, redact, metadata cleanup, background removal, OCR, structured extraction, image conversion, compression, PDF creation, searchable PDFs, batch ZIP and screenshot workflow recipes. The existing PDF creation pipeline is designed for screenshot pagination. Photo conversion is a separate intent with one image per page.
- The existing encoder adjusts quality with actual-byte checks, and its documented resize control only scales down. The editor already provides transform validation and rendering. The expansion reuses these capabilities and adds layouts and file-size ranges.
- PDF.js already opens and previews pages with JavaScript evaluation disabled. pdf-lib already writes PDFs. No external PDF service is necessary.
- The previous HEIC decoder was removed because its compiled LGPL components and HEVC distribution terms were unresolved. The V3 fallback uses platform-native decoding only. See [V2.1 distribution review](../v2.1/HEIC-LICENSE-RELEASE.md).
- Route metadata, canonicals, rich documentation and sitemap lastmod already have shared sources. The public robots rules allow search crawlers by default and block private share and developer paths. Keep that policy and align the bare private path with its descendants.
- The old site title and directory position all tools as screenshot-specific. Expand the directory and homepage while retaining screenshot-focused page titles and workflow content. Do not use separate doorway routes for file-size presets.
- Analytics has safe route allowlisting, consent checks, private-path exclusions and UTM handling. Reuse those protections and limit new events to fixed names and route-derived labels.
- Interactive modules and large model assets are already split and self-hosted. Keep image and PDF processing lazy and sequential. Use lab results only for local performance comparisons.

Baseline tests and final verification are recorded in the V3 verification report.
