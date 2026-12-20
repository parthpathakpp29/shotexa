# Wedding Studio Batch 1

This review adds 14 designs to the original 28. The main gallery includes all 42 designs across seven occasions. The Wedding, Haldi and Mehndi filters gain six, four and four designs respectively. The branch also carries the existing 12-template seasonal candidate.

The dedicated batch checkout starts from the local SEO release SHA `5c96c40` and includes a hash-verified copy of the seasonal work. The existing development and seasonal checkouts are separate. Public verification before this review found 28 live wedding designs, a 200 sitemap with the existing SEO dates, and a 404 at the Christmas Card Maker URL.

## Creative direction

| Ceremony | Design | Art direction |
| --- | --- | --- |
| Wedding | Royal Palace | Blue-hour Rajasthani architectural watercolor |
| Wedding | Editorial Romance | Warm fashion photograph with a photo-free typographic composition |
| Wedding | Pichwai Heritage | Lotus wetland and peacocks on aubergine |
| Wedding | Sacred Vows | Tamil gopuram, jasmine and dawn light |
| Wedding | Coastal Wedding | Konkan shoreline in sea-glass watercolor |
| Wedding | Forever Together | Illustrated couple, sandstone and pale garden roses |
| Haldi | Marigold Courtyard | Diagonal sunlit haveli and painted marigold urns |
| Haldi | Citrus Sunshine | Fresh lemons and cobalt majolica |
| Haldi | Haldi Hues | Illustrated turmeric ceremony on hibiscus pink |
| Haldi | Golden Memories | Replaceable candid portrait on painted botanical stationery |
| Mehndi | Emerald Garden | Bronze conservatory arch and moonlit foliage |
| Mehndi | Mehndi Carnival | Saturated mirrorwork, ribbons and thread tassels |
| Mehndi | Henna Tales | Fine sepia study of mehndi-adorned hands |
| Mehndi | Tropical Mehndi | Oversized tropical leaves and scarlet anthuriums |

The design audit covered the original 28 gallery images. Heritage references documented a variety of regional motifs, while contemporary stationery references helped establish the role of tactile illustration, restraint, and personalised type. All paintings and the two fictional sample photos were made with the built-in image generator from original prompts.

- Architecture, heritage and tactile detail. [Mubaarak Studio’s recent suites](https://www.mubaarakstudio.com/celebrations), [PaperBaag’s Royal Indian Edit](https://www.paperbaagcompany.com/wedding-cards-inside), [CHARLA’s Indian stationery](https://www.charlaindia.com/pages/charla)
- Colour, illustrated ceremonies and trend reference. [The Knot’s Indian wedding stationery](https://www.theknot.com/real-weddings/indian-wedding-stationery-photos), [Pinterest Predicts](https://create.pinterest.com/en-in/blog/2026-pinterest-predicts-trends-and-content-ideas/), [Who What Wear’s 2027 stationery trends](https://www.whowhatwear.com/living/wedding/wedding-design-trends-2027)
- Digital product comparison. [Nimantran template browsing](https://www.getnimantran.com/templates), [FunctionCard’s invitation example](https://functioncard.com/t/blush-lotus)

## Implementation

The existing Wedding Studio registry drives filters, gallery counts, the preview picker and structured data. The shared canvas editor renders the new layouts with independently editable names, family intro, ceremony wording, date, time and venue. Hindi and English flow through the existing font and text-fitting engine. Photos use the existing local upload, replacement, cropping and removal controls. All 14 accept optional photos. Editorial Romance and Golden Memories have larger photo slots with a complete photo-free layout.

Illustration sources are 1060 × 1484 WebP, while the independently rendered text uses the chosen export dimensions. PNG, JPG and exact-size flattened RGB PDF share the editor renderer. Wedding Batch 1 uses the existing 5 × 7, A4, A3, 4:5, 9:16 and square sizes. When the ratio differs from 5:7, the canvas retains the artwork proportions and fills the surrounding area with the chosen paper colour.

The three ceremony pages use descriptive preview text, same-origin WebP previews and a server-rendered ItemList. Existing canonical URLs, planner links, and the sitemap remain in use. Gallery thumbnails and full-resolution editor artwork are separate static assets. Local sample photos load only when selected in the editor.

## Next batches

- Batch 2 adds 10 designs across Sangeet, DJ Night and Cocktail Party, and Reception. This brings the catalogue to 52.
- Batch 3 adds eight designs across Engagement and Roka, Save the Date, Welcome Boards and a Wedding Itinerary. This brings the catalogue to 60. Add occasion types and landing pages only when those designs and sufficiently distinct page content are ready.
- Batch 4 coordinates designs across the 60-design catalogue. Shared couple details should use a browser-local model and reuse the existing draft and layout primitives. Consider dedicated landing pages for suites with distinct content and intent.

