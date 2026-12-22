# Discovery and release

## Keyword-to-URL mapping

| URL | Primary job | Useful secondary intent |
| --- | --- | --- |
| `/image-resizer` | Image resizer, photo dimensions | 20 KB, 50 KB and 100 KB photo resizing, signature resizing, percentage and print dimensions |
| `/compress-pdf` | Compress PDF, PDF size reducer | PDF under 100 KB, 200 KB, 500 KB, 1 MB or 2 MB |
| `/jpg-to-pdf` | JPG to PDF, image to PDF | Photos, PNG and WebP to ordered PDF with margins and paper size |
| `/merge-pdf` | Merge PDF, combine PDFs | Reorder and remove selected pages |
| `/qr-code-generator` | Static QR generator | Wi-Fi, contact, logo, custom QR, bulk from CSV and printable sheets |
| `/qr-code-scanner` | QR scanner | QR from screenshots, photos and an optional camera |
| `/heic-to-jpg` | Convert supported HEIC to JPG | Batch HEIC to JPEG, PNG or WebP on browsers that decode it |
| `/screenshot-to-pdf` | Screenshot-specific PDF conversion | Long screenshot pagination and breaks |
| `/compress-screenshot` | Compress existing screenshots | Screenshot quality and size optimization without resizing by default |

The sitemap contains canonical working tools. Their server-rendered body covers definitions, formats, quick steps, privacy, limitations, examples and related tools. Existing URLs are retained. Target presets share the substantive workflows that implement them. UTM parameters do not change canonicals.

## Search and AI discovery

- Build for discoverable and indexable pages with useful visible text, direct internal links and supporting examples. Google’s generative search guidance builds on Search fundamentals, and provides no special schema or AI text file requirement. [Google AI features](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)
- The existing production wildcard permits search crawlers. Private and developer paths remain excluded. Preview builds use the existing noindex controls. OpenAI treats search and training user agents independently. Preserve the existing training policy. [OpenAI crawler documentation](https://developers.openai.com/api/docs/bots)
- Perplexity documents PerplexityBot for its search results. Check deployment-level security or CDN rules in addition to robots before release. [Perplexity crawler documentation](https://docs.perplexity.ai/docs/resources/perplexity-crawlers)
- Breadcrumbs match the UI. Application data identifies free web tools. Google’s software app rich result requirements include a real review or aggregate rating, so the markup makes no claim of eligibility. [Google software app structured data](https://developers.google.com/search/docs/appearance/structured-data/software-app)
- Main page content and sitemap dates are maintained together. [Google lastmod guidance](https://developers.google.com/search/blog/2023/06/sitemaps-lastmod-ping)

## Owner dashboard

1. In Search Console, submit the canonical sitemap after approval. Check indexed status and inspect the seven canonical tool URLs. Segment impressions and clicks by page, query, device and country. Record trends and search intent changes separately from release traffic.
2. In Bing Webmaster Tools, submit the sitemap and inspect URL status. Review Bing Search Performance for traffic and AI Performance for cited pages where the feature is available. [Bing AI Performance](https://blogs.bing.com/webmaster/2026/2/Introducing-AI-Performance-in-Bing-Webmaster-Tools-Public-Preview/)
3. Compare organic landing-page sessions by canonical tool and visible acquisition source. Count observed referrers such as ChatGPT or Perplexity only when identifiable. Referral totals cannot count untagged or private AI referrals.
4. Use consented events by `tool_id` and route. Compare `processing_completed` to `processing_started`, and download initiations (`export_completed`) to completed runs. Inspect `processing_failed` and `batch_started` alongside the completion ratio. Download events record initiation because the browser does not expose whether users saved or opened the file.
5. Validate existing UTM behavior at production smoke test. Use Search Console and CrUX where sample coverage exists for field Core Web Vitals. Keep local lab measurements separate.

## Release gates

- Verify the final branch, automated test results, generated-file checks and privacy report. Review visual evidence on mobile, tablet and desktop.
- Set the production canonical origin and verify indexability on that hostname. Confirm preview noindex and deployment protection separately.
- Run physical Safari HEIC checks before promoting the native converter and upload synthetic fixtures only. Check camera permission and cleanup on iOS and Android.
- Set `NEXT_PUBLIC_SHOTEXA_SUPPORT_EMAIL` to an owner-approved monitored inbox. The Contact page and footer link activate when a valid address is configured. The existing source has no verified support address.
- Check production sitemap, canonical, robots, social cards, internal links, Search Console and Bing webmaster configuration after the owner approves a release.
- Keep regression and rollback evidence for the currently deployed release. The V3 work is local. Search rankings and AI citations depend on the platforms.
