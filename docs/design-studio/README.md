# Shotexa Design Studio

The Christmas and New Year collections extend Shotexa’s existing browser-local stationery editor. The worktree is based on verified production release `5c96c40abf799e152ec142600be7dc8228e9e51a`. The collections now have six designs each.

## Architecture

- `src/config/design-studio.ts` supplies each published collection’s path, title, description, examples, FAQs and related navigation. `src/config/routes.ts` builds the same canonical and robots metadata used on existing Shotexa pages.
- `src/core/design-studio/templates.ts` defines each design’s palette, English and Hindi samples, text layer positions and optional media slots. `src/core/design-studio/art.ts` draws the collection’s decorative artwork. The year, greeting and event information are editable layers.
- Collection pages render their gallery and guidance in Next server HTML. Opening a design loads the shared editor and selected artwork on demand. Wedding pages still enter through their existing editor and gallery.
- The selected card uses the shared canvas render, font loading, image validation, cropping, preview and download paths. Optional logo slots use contain sizing to preserve their aspect ratio. Cards are centered with matching paper on social and other aspect ratios.
- A template can use a full-bleed bitmap under the shared text and media layers. The browser loads it when the design opens. The New Year Memories photo crop and demo are separate from its artwork. Its greeting, year, and message also have a layout for use without a photo.
- The seasonal cards support PNG, JPG and flattened RGB PDF. Print sizes include 5 × 7 inches, A4 and A3. Social sizes include 1080 × 1080, 1080 × 1350 and 1080 × 1920. The watercolor and added photos are raster artwork. Their detail remains bounded by the source image and the existing browser decode limits.
- The existing IndexNow action reads the sitemap from a promoted deployment and retains its existing opt-in sender gate. This implementation adds sitemap entries through the normal route registry.

## Extending the collection

Define the next published collection in the page registry and give its templates stable IDs and localized sample wording. Add only the editable layers and optional slots that each design visibly uses. Reuse the Wedding Studio print, media and export behavior. Keep future collection shortcuts and sitemap records out of published navigation until their pages are ready.

| Planned work | Scope |
| --- | --- |
| Birthday Studio | 12 premium templates |
| Premium Wedding expansion | Eight templates |
| Indian family and religious functions | 16 templates, including Griha Pravesh |
| Regional language invitations | Language samples, script-appropriate fonts and layout checks |
| Matching Wedding stationery | Related designs and size profiles |
| Festival and business greeting posters | Festival art, reusable years and business details |

Anniversary, Engagement and Baby Shower can use the same registration pattern. Matching stationery can group template IDs under a collection when its product requirements are known.

## Artwork and review

The original ornament linework, botanical sprays, folk trees, dial, ribbons, poster motifs and corporate linework are drawn by the project. The watercolor and fictional demo photo were made with the built-in image generation tool and optimized to WebP. Reference research considered [Minted’s contemporary holiday cards](https://www.minted.com/category/holiday/contemporary-holiday-cards) and [Paper Source’s holiday photo cards](https://www.papersource.com/collections/custom-holiday-photo-cards) for print treatments and framing.

1. [Winter village](../../public/design-studio/art/winter-village.webp). “Original illustration asset for an elegant Christmas stationery layout, no text or symbols resembling letters. A distinctly hand-painted archival watercolor of a fictional alpine hamlet at blue hour, snow-covered hipped roofs, tiny glowing pale amber windows, layered delicate firs, soft ice-blue mountains, indigo and pale slate shadows. Wide landscape composition 3:2, snowy houses clustered near the middle over a sweep of snow, subtly uneven watercolor pigment edges and cold-pressed cotton grain. Top fifth very light icy white paper with only faint sky pigment. Quiet, contemporary premium stationery illustration, no border, no dates, no logos, no typography.”
2. [Family demo](../../public/design-studio/art/family-demo.webp). “Original realistic editorial photograph for an optional fictional family photo inside a premium digital holiday greeting template. Landscape 3:2 composition. A young South Asian family, two adults and one preschool-age child, leaning together laughing on a snow-dusted old cedar porch, winter cream knits and one deep burgundy scarf, warm amber lights and fresh evergreen behind them. Candid movement and tender expressions, shot on lightly grainy film, restrained colours, realistic very soft winter daylight. Keep the three faces comfortably within the central two thirds with space over their heads. No text, borders, props with lettering, watermark or logos.”

The four additions use original text-free bitmap artwork generated for the composition of each card.

- Christmas Magic places hand-painted Santa, wrapped gifts, and a warmly lit cottage beneath a parchment area reserved for editable wording.
- Classic Christmas frames an oxblood center with realistic garnet and antique-gold ornaments, fir branches, and velvet.
- Fireworks Celebration surrounds an editable serif year with golden fireworks over a dark waterfront.
- New Year Memories uses a champagne paper and ribbon background with a separate photo slot and an optional fictional celebration photo.

Run the screenshot script against a local preview using `node scripts/design-studio-previews.mjs`. Use `--new-templates` to capture the four additions and generate their thumbnails without rewriting the approved gallery assets or social cards. Add `--proofs-only` when generating thumbnails before the first preview serves them. Use `--pages-only` to refresh landing screenshots. It saves each card through the editor, verifies PNG dimensions, generates WebP thumbnails and JPEG share cards, and captures desktop and mobile screenshots for the three landing pages. Set `DESIGN_STUDIO_URL` and `DESIGN_STUDIO_EVIDENCE` to use a different localhost port or output directory.
