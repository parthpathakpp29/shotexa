import { WEDDING_TEMPLATES, type Occasion, type WeddingTemplate } from "./catalog";

// Presentation order only: template definitions and authored drafts stay unchanged.
const FEATURED_ORDER = [
  "rajwada-courtyard", "rangrez", "noor-e-sangeet", "champagne-elegance", "nachde-nights",
  "olive-forever", "rose-vows", "polaroid-save-the-date", "haldi-party", "colourful-mehndi",
  "bw-editorial-wedding", "we-do-wedding", "editorial-triptych", "warm-mosaic", "welcome-mahal", "welcome-bagh",
];
export function orderWeddingTemplates(templates: readonly WeddingTemplate[]): WeddingTemplate[] {
  const rank = (id: string) => { const index = FEATURED_ORDER.indexOf(id); return index < 0 ? FEATURED_ORDER.length : index; };
  return [...templates].sort((a, b) => rank(a.id) - rank(b.id));
}
export function featuredWeddingTemplate(occasion: Occasion): WeddingTemplate {
  return orderWeddingTemplates(WEDDING_TEMPLATES.filter(template => template.occasion === occasion))[0];
}
export function weddingPreviewPath(id: string): string { return "/wedding/previews/" + id + ".webp"; }
