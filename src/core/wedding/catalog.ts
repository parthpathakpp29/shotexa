import { MODERN_TEMPLATES,modernWording } from "./modern";
import { PREMIUM_TEMPLATES, premiumWording } from "./premium";
import { WEDDING_EDITION_ONE } from "./edition-one";
import { WEDDING_EDITION_TWO } from "./edition-two";
import { WEDDING_EDITION_THREE } from "./edition-three";
import { itinerarySamples, type WeddingItineraryEvent } from "./itinerary";
import { editionWording, type WeddingEdition } from "./edition-layout";
export const OCCASIONS = ["Wedding", "Haldi", "Mehndi", "Sangeet", "DJ Night & Cocktail", "Reception", "Engagement & Roka", "Welcome Board", "Save the Date", "Wedding Itinerary"] as const;
export type Occasion = typeof OCCASIONS[number];
export type Motif = "palace" | "marigold" | "botanical" | "lotus" | "stars" | "arch" | "paisley";
export interface WeddingTemplate {
  id: string; name: string; occasion: Occasion; motif: Motif;
  paper: string; ink: string; accent: string; flower: string; description: string;
  premium?: boolean; modern?:boolean; edition?: WeddingEdition; artwork?: {src:string;width:number;height:number};
}
export const WEDDING_TEMPLATES: WeddingTemplate[] = [
  { id: "gulabi-palace", name: "Gulabi Palace", occasion: "Wedding", motif: "palace", paper: "#fae9e5", ink: "#702d42", accent: "#b87949", flower: "#b95a72", description: "Rose-pink palace arches, copper borders and a lotus courtyard." },
  { id: "ivory-lotus", name: "Ivory Lotus", occasion: "Wedding", motif: "lotus", paper: "#fff9ed", ink: "#294e49", accent: "#997240", flower: "#cf8f91", description: "Hand-drawn lotus petals and quiet ivory paper with green lettering." },
  { id: "midnight-vows", name: "Midnight Vows", occasion: "Wedding", motif: "stars", paper: "#182e42", ink: "#fff1d3", accent: "#d9b573", flower: "#c38c88", description: "A midnight-blue sky, a gold sunburst and delicate constellation details." },
  { id: "marigold-morning", name: "Marigold Morning", occasion: "Haldi", motif: "marigold", paper: "#fff2b7", ink: "#663217", accent: "#b75b19", flower: "#eea42d", description: "Hanging marigold garlands and sunny turmeric-yellow paper." },
  { id: "haldi-courtyard", name: "Haldi Courtyard", occasion: "Haldi", motif: "arch", paper: "#f7cc5b", ink: "#543721", accent: "#8e4e23", flower: "#f6edc6", description: "A terracotta courtyard arch with cream floral corner ornaments." },
  { id: "henna-garden", name: "Henna Garden", occasion: "Mehndi", motif: "botanical", paper: "#eaf0d8", ink: "#294d34", accent: "#71863b", flower: "#b76c6e", description: "Olive leaf sprays and tiny rose buds around a botanical invitation." },
  { id: "emerald-paisley", name: "Emerald Paisley", occasion: "Mehndi", motif: "paisley", paper: "#153f36", ink: "#fff0cb", accent: "#d3af68", flower: "#c98977", description: "Gold paisley ornaments on deep emerald with a dotted henna border." },
  { id: "sangeet-stars", name: "Sangeet Stars", occasion: "Sangeet", motif: "stars", paper: "#302342", ink: "#fff0dc", accent: "#d6aa68", flower: "#cb799a", description: "Plum paper, golden stars and an evening celebration sunburst." },
  { id: "rose-rhythm", name: "Rose Rhythm", occasion: "Sangeet", motif: "arch", paper: "#f6d9df", ink: "#76294b", accent: "#a55167", flower: "#bb6a88", description: "A scalloped rose arch and floral flourishes for a musical evening." },
  { id: "royal-reception", name: "Royal Reception", occasion: "Reception", motif: "palace", paper: "#f0e8d7", ink: "#343e59", accent: "#a17c48", flower: "#7a879e", description: "Indigo palace silhouettes and antique-gold lines on parchment." },
  { id: "moonlit-reception", name: "Moonlit Reception", occasion: "Reception", motif: "lotus", paper: "#25353e", ink: "#f4ead6", accent: "#c4b08d", flower: "#c49191", description: "Blush lotus flowers and silver-gold detailing on slate blue." },
  { id: "welcome-bagh", name: "Welcome to the Bagh", occasion: "Welcome Board", motif: "botanical", paper: "#f2f1e4", ink: "#305746", accent: "#7c8d59", flower: "#ce8b86", description: "A leafy garden border with generous space for a wedding welcome." },
  { id: "welcome-mahal", name: "Welcome Mahal", occasion: "Welcome Board", motif: "palace", paper: "#f6e3cf", ink: "#87472c", accent: "#b87a4b", flower: "#c99578", description: "Warm sandstone palace gates and an ornamental entrance-board frame." },
  { id: "our-next-chapter", name: "Our Next Chapter", occasion: "Save the Date", motif: "arch", paper: "#e4e9ee", ink: "#344864", accent: "#778ba4", flower: "#b5858b", description: "A modern blue arch and understated flowers for your date announcement." },
];
WEDDING_TEMPLATES.push(...PREMIUM_TEMPLATES,...MODERN_TEMPLATES, ...WEDDING_EDITION_ONE, ...WEDDING_EDITION_TWO, ...WEDDING_EDITION_THREE);

export const PRINT_SIZES = {
  invitation: { label: "5 × 7 in · 300 ppi", width: 1500, height: 2100, mm: [127, 177.8], ppi: 300 },
  a4: { label: "A4 · 300 ppi", width: 2480, height: 3508, mm: [210, 297], ppi: 300 },
  a3: { label: "A3 welcome board · 240 ppi", width: 2806, height: 3969, mm: [297, 420], ppi: 240 },
} as const;
export type PrintSize = keyof typeof PRINT_SIZES;
export interface WeddingDraft {
  templateId: string; occasion: Occasion; language: "en" | "hi"; name1: string; name2: string;
  intro: string; heading: string; year?: string; eventSubtitle: string; tagline: string; date: string; time: string; venue: string; message: string;
  itinerary?: WeddingItineraryEvent[];
  paper: string; ink: string; accent: string; font: "serif" | "sans"; textScale: number;
}
export const OCCASION_HINDI: Record<Occasion, string> = { Wedding: "शुभ विवाह", Haldi: "हल्दी समारोह", Mehndi: "मेहंदी की शाम", Sangeet: "संगीत संध्या", "DJ Night & Cocktail": "डीजे और कॉकटेल की शाम", Reception: "स्वागत समारोह", "Welcome Board": "आपका स्वागत है", "Save the Date": "शुभ दिन याद रखें", "Engagement & Roka": "सगाई और रोका", "Wedding Itinerary": "विवाह कार्यक्रम" };
export function templateById(id: string) { return WEDDING_TEMPLATES.find(t => t.id === id) ?? WEDDING_TEMPLATES[0]; }
export function starterDraft(occasion: Occasion, language: "en" | "hi" = "en", templateId?: string): WeddingDraft {
  const t = WEDDING_TEMPLATES.find(t => t.id === templateId && t.occasion === occasion) ?? WEDDING_TEMPLATES.find(t => t.occasion === occasion)!;
  return { templateId: t.id, occasion, language, intro:"", eventSubtitle:"", tagline:"", heading: premiumWording(t.id,language)?.heading ?? (language === "hi" ? OCCASION_HINDI[occasion] : occasion === "Welcome Board" ? "Welcome to our wedding" : occasion),
    name1: language === "hi" ? "आर्या" : "Aarya", name2: language === "hi" ? "विवान" : "Vivaan", date: "2027-02-14", time: language === "hi" ? "शाम ६ बजे से" : "6:00 pm onwards",
    venue: language === "hi" ? "गुलमोहर बाग, जयपुर" : "Gulmohar Bagh, Jaipur", message: language === "hi" ? "सपरिवार पधारकर हमारे नए जीवन को अपना आशीर्वाद दें।" : "Together with our families, we invite you to celebrate a lifetime of love.",
    paper: t.paper, ink: t.ink, accent: t.accent, font: "serif", textScale: 1, ...premiumWording(t.id,language),...modernWording(t.id,language),...editionWording(t.edition, language),
    ...(t.edition?.itinerary && { itinerary: itinerarySamples(language) }) };
}
export function formattedDate(date: string, language: "en" | "hi") {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return "";
  const value = new Date(date + "T12:00:00Z");
  if (!Number.isFinite(value.getTime()) || value.toISOString().slice(0, 10) !== date) return "";
  return new Intl.DateTimeFormat(language === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(value);
}


/** Template switches preserve authored wording; only untouched sample fields adopt the new design. */
export function selectWeddingTemplate(previous:WeddingDraft,id:string):WeddingDraft {
 const next=templateById(id), old=templateById(previous.templateId);
 const before=starterDraft(old.occasion,previous.language,old.id), after=starterDraft(next.occasion,previous.language,next.id);
 const result={...previous,templateId:next.id,occasion:next.occasion,paper:next.paper,ink:next.ink,accent:next.accent};
 for(const key of ["intro","heading","eventSubtitle","tagline","message","time","date","venue"] as const) if(!previous[key] || previous[key]===before[key])result[key]=after[key];
 if (after.itinerary && !result.itinerary) result.itinerary=after.itinerary;
 return result;
}
