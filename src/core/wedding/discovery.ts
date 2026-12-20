import { WEDDING_TEMPLATES, templateById, type Occasion, type WeddingTemplate } from "./catalog";

// Presentation order only: template definitions and authored drafts stay unchanged.
const FEATURED_ORDER = [
  "royal-palace", "emerald-garden", "citrus-sunshine", "editorial-romance", "pichwai-heritage",
  "royal-roka", "grand-welcome", "our-little-story", "the-wedding-weekend",
  "forever-begins", "garden-of-love", "the-ring-ceremony", "mark-your-calendar",
  "bollywood-glamour", "cocktail-affair", "modern-romance", "royal-sangeet", "the-grand-reception",
  "neon-nights", "rhythm-and-lights", "champagne-garden", "disco-fever", "midnight-luxury",
  "marigold-courtyard", "henna-tales", "sacred-vows", "golden-memories", "coastal-wedding",
  "mehndi-carnival", "forever-together", "haldi-hues", "tropical-mehndi",
  "rajwada-courtyard", "rangrez", "noor-e-sangeet", "champagne-elegance", "nachde-nights",
  "olive-forever", "rose-vows", "polaroid-save-the-date", "haldi-party", "colourful-mehndi",
  "bw-editorial-wedding", "we-do-wedding", "editorial-triptych", "warm-mosaic", "welcome-mahal", "welcome-bagh",
];
export function orderWeddingTemplates(templates: readonly WeddingTemplate[]): WeddingTemplate[] {
  const rank = (id: string) => { const index = FEATURED_ORDER.indexOf(id); return index < 0 ? FEATURED_ORDER.length : index; };
  return [...templates].sort((a, b) => rank(a.id) - rank(b.id));
}
export function featuredWeddingTemplate(occasion: Occasion): WeddingTemplate {
  // Keep the existing starter draft available before opening the new artwork in the editor.
  const designs = orderWeddingTemplates(WEDDING_TEMPLATES.filter(template => template.occasion === occasion));
  return designs.find(template => !template.edition) ?? designs[0];
}
export function weddingPreviewPath(id: string): string { return "/wedding/previews/" + id + ".webp"; }
export function weddingPreviewLink(id: string): string {
  return templateById(id).edition ? weddingPreviewPath(id) : "/wedding/templates/" + id + ".svg";
}
export function isWeddingPhotoDesign(template: WeddingTemplate): boolean {
  return Boolean(template.modern || template.edition?.photo.demo);
}
