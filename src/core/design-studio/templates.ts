import type { WeddingDraft } from "@/core/wedding/catalog";
import type { PhotoSlot } from "@/core/wedding/modern";
import type { LayerField, WeddingTextLayer } from "@/core/wedding/premium";

export type SeasonalField = "intro" | "heading" | "year" | "name1" | "date" | "time" | "venue" | "message" | "tagline";
type Wording = Record<SeasonalField, string>;
export interface StudioTemplate {
  id: string;
  name: string;
  description: string;
  kind: string;
  paper: string;
  ink: string;
  accent: string;
  layers: WeddingTextLayer[];
  fallbackLayers?: WeddingTextLayer[];
  photos?: PhotoSlot[];
  illustration?: { src: string; width: number; height: number; placement?: "full-bleed" };
  wording: Record<"en" | "hi", Partial<Wording>>;
}

const layers = {
  intro: "Intro line", heading: "Greeting", year: "Year", name1: "From",
  date: "Date", time: "Time", venue: "Venue", message: "Message", tagline: "Extra note",
} satisfies Record<SeasonalField, string>;

function line(
  field: LayerField & SeasonalField, x: number, y: number, width: number, height: number,
  max: number, options: Partial<WeddingTextLayer> = {},
): WeddingTextLayer {
  return { field, label: layers[field], x, y, width, height, max, min: field === "year" ? 48 : 19, lineHeight: 1.19, ...options };
}

const small = { style: "sans", tracking: 3.2 } as const;
const body = { style: "sans", lineHeight: 1.4 } as const;
const left = { align: "left" } as const;

function fullBleedIllustration(id: string): NonNullable<StudioTemplate["illustration"]> {
  return { src: "/design-studio/art/" + id + ".webp", width: 1060, height: 1484, placement: "full-bleed" };
}

export const CHRISTMAS_TEMPLATES: StudioTemplate[] = [
  {
    id: "emerald-christmas", name: "Emerald Christmas", kind: "Botanical greeting",
    description: "Gold baubles and engraved evergreen sprays on deep emerald paper.",
    paper: "#0b352d", ink: "#fff1cb", accent: "#e8bf77",
    layers: [
      line("intro", 210, 446, 580, 52, 21, small),
      line("heading", 127, 510, 746, 272, 118, { lineHeight: .98 }),
      line("message", 235, 824, 530, 112, 25, body),
      line("name1", 170, 1030, 660, 58, 30, { style: "italic" }),
    ],
    wording: {
      en: { intro: "WARM WISHES FOR", heading: "Merry\nChristmas", message: "May your home be filled with candlelight, laughter and the people you love.", name1: "With love, the Mehtas" },
      hi: { intro: "प्यार भरी शुभकामनाएँ", heading: "मेरी\nक्रिसमस", message: "आपका घर खुशियों, हँसी और अपनों के प्यार से भरा रहे।", name1: "सप्रेम, मेहता परिवार" },
    },
  },
  {
    id: "winter-wonderland", name: "Winter Wonderland", kind: "Watercolor greeting",
    description: "A blue watercolor village with snowy roofs and warmly lit windows.",
    paper: "#f4f6fb", ink: "#213958", accent: "#385a80",
    illustration: { src: "/design-studio/art/winter-village.webp", width: 1536, height: 1024 },
    layers: [
      line("intro", 155, 114, 690, 54, 20, small),
      line("heading", 112, 190, 776, 195, 115, { style: "italic", lineHeight: 1 }),
      line("message", 195, 382, 610, 87, 25, body),
      line("name1", 120, 1240, 760, 68, 24, { ...small, accent: true }),
    ],
    wording: {
      en: { intro: "FROM OUR HOME TO YOURS", heading: "Peace on Earth", message: "Wishing you a quiet, kind and beautiful Christmas.", name1: "WITH LOVE, MIRA & ARUN" },
      hi: { intro: "हमारे घर से आपके घर तक", heading: "शांति और स्नेह", message: "आपको एक शांत, सुंदर और खुशहाल क्रिसमस की शुभकामनाएँ।", name1: "सप्रेम, मीरा और अरुण" },
    },
  },
  {
    id: "christmas-memories", name: "Christmas Memories", kind: "Family photo card",
    description: "A burgundy family card with a large photo mount and warm ivory lettering.",
    paper: "#631f34", ink: "#fff0d9", accent: "#e5bd8f",
    photos: [{ id: "family-photo", label: "Family photo", x: 94, y: 225, width: 812, height: 600, radius: 0, frame: 13, bottomFrame: 20, demo: "/design-studio/art/family-demo.webp" }],
    layers: [
      line("intro", 135, 100, 730, 54, 21, small),
      line("heading", 75, 870, 850, 183, 112, { style: "italic", lineHeight: 1 }),
      line("message", 175, 1052, 650, 100, 23, body),
      line("name1", 125, 1190, 750, 61, 22, small),
    ],
    fallbackLayers: [
      line("intro", 135, 353, 730, 54, 21, small),
      line("heading", 88, 463, 824, 242, 124, { style: "italic", lineHeight: 1 }),
      line("message", 165, 778, 670, 128, 28, body),
      line("name1", 125, 956, 750, 69, 23, small),
    ],
    wording: {
      en: { intro: "CHRISTMAS AT OUR HOUSE", heading: "Joy lives here", message: "Here’s to more slow mornings and little moments together.", name1: "LOVE, THE KAPOOR FAMILY" },
      hi: { intro: "हमारे घर का क्रिसमस", heading: "खुशियों का घर", message: "साथ बिताए छोटे-छोटे पलों के नाम।", name1: "सप्रेम, कपूर परिवार" },
    },
  },
  {
    id: "nordic-christmas", name: "Nordic Christmas", kind: "Minimal greeting",
    description: "Cranberry block-print trees and folk stars on warm oat paper.",
    paper: "#f5ebd9", ink: "#6e2533", accent: "#8a3443",
    layers: [
      line("intro", 175, 183, 650, 54, 21, small),
      line("heading", 125, 718, 750, 210, 110, { lineHeight: 1 }),
      line("message", 205, 960, 590, 104, 26, body),
      line("name1", 170, 1162, 660, 50, 20, small),
    ],
    wording: {
      en: { intro: "A LITTLE WINTER WISH", heading: "God Jul", message: "May the season be still, bright and full of good company.", name1: "ALL OUR LOVE" },
      hi: { intro: "सर्दियों की मीठी शुभकामना", heading: "शुभ क्रिसमस", message: "यह मौसम सुकून, रोशनी और अपनों के साथ से भरा रहे।", name1: "ढेर सारा प्यार" },
    },
  },
  {
    id: "christmas-magic", name: "Christmas Magic", kind: "Illustrated greeting",
    description: "A painted Santa sets gifts by a lantern-lit cottage in a snowy fir forest.",
    paper: "#f6e7d2", ink: "#4d1f25", accent: "#715023",
    illustration: fullBleedIllustration("christmas-magic"),
    layers: [
      line("intro", 120, 97, 760, 50, 21, { ...small, accent: true }),
      line("heading", 100, 180, 800, 211, 98, { style: "italic", lineHeight: .98 }),
      line("message", 173, 410, 654, 95, 27, body),
      line("name1", 155, 516, 690, 48, 21, { ...small, accent: true }),
    ],
    wording: {
      en: { intro: "ON A SNOWY CHRISTMAS EVE", heading: "A little\nChristmas magic", message: "May the good things find their way to your door this Christmas.", name1: "WITH LOVE, THE KAPOORS" },
      hi: { intro: "क्रिसमस की बर्फ़ीली शाम", heading: "क्रिसमस का\nमीठा जादू", message: "इस क्रिसमस आपके घर ढेर सारी खुशियाँ आएँ।", name1: "सप्रेम, कपूर परिवार" },
    },
  },
  {
    id: "classic-christmas", name: "Classic Christmas", kind: "Heirloom ornament greeting",
    description: "Red glass and aged-gold baubles with fir and velvet ribbons on oxblood paper.",
    paper: "#330b0c", ink: "#fff0d1", accent: "#edc586",
    illustration: fullBleedIllustration("classic-christmas"),
    layers: [
      line("intro", 245, 500, 510, 46, 21, { ...small, accent: true }),
      line("heading", 115, 575, 770, 242, 125, { lineHeight: .94 }),
      line("message", 200, 860, 600, 96, 26, body),
      line("name1", 200, 978, 600, 48, 21, { ...small, accent: true }),
    ],
    wording: {
      en: { intro: "COMFORT & JOY", heading: "Merry\nChristmas", message: "May the season bring good company, familiar songs and a little time to rest.", name1: "WARM WISHES, THE RAOS" },
      hi: { intro: "सुकून और खुशियाँ", heading: "मेरी\nक्रिसमस", message: "यह मौसम अपनों के साथ और मीठी यादों से भरा रहे।", name1: "हार्दिक शुभकामनाएँ, राव परिवार" },
    },
  },
];

export const NEW_YEAR_TEMPLATES: StudioTemplate[] = [
  {
    id: "midnight-2027", name: "Midnight 2027", kind: "Art Deco greeting",
    description: "An engraved gold dial and stepped Deco border on black paper.",
    paper: "#151412", ink: "#f7e7c9", accent: "#e7bd72",
    layers: [
      line("intro", 155, 235, 690, 59, 22, { ...small, accent: true }),
      line("year", 109, 540, 782, 282, 255, { lineHeight: 1, accent: true }),
      line("heading", 135, 862, 730, 126, 78, { style: "italic" }),
      line("message", 205, 1016, 590, 110, 25, body),
      line("name1", 160, 1187, 680, 56, 22, small),
    ],
    wording: {
      en: { intro: "JUST AFTER MIDNIGHT", year: "2027", heading: "Happy New Year", message: "Here’s to bright beginnings and good things to come.", name1: "WITH OUR WARMEST WISHES" },
      hi: { intro: "आधी रात के बाद", year: "2027", heading: "नव वर्ष मंगलमय हो", message: "नई शुरुआत और आने वाली खुशियों के नाम।", name1: "हार्दिक शुभकामनाएँ" },
    },
  },
  {
    id: "golden-celebration", name: "Golden Celebration", kind: "Champagne greeting",
    description: "Champagne paper, sculptural ribbons and asymmetrical editorial type.",
    paper: "#f7ead9", ink: "#492f2c", accent: "#75483a",
    layers: [
      line("intro", 108, 296, 700, 58, 22, { ...small, ...left }),
      line("heading", 102, 385, 790, 366, 162, { ...left, lineHeight: .98 }),
      line("year", 110, 762, 380, 127, 104, { ...left, style: "italic", accent: true, lineHeight: 1 }),
      line("message", 113, 958, 600, 158, 29, { ...body, ...left }),
      line("name1", 113, 1181, 580, 62, 24, { ...small, ...left }),
    ],
    wording: {
      en: { intro: "THE ART OF BEGINNING AGAIN", heading: "Here’s to\na new year", year: "2027", message: "To kind surprises, good company and everything we have yet to discover.", name1: "CHEERS, MAYA" },
      hi: { intro: "फिर से शुरुआत की खुशी", heading: "नए साल\nके नाम", year: "2027", message: "मीठे आश्चर्यों, अच्छे साथ और आने वाली नई खुशियों के नाम।", name1: "सप्रेम, माया" },
    },
  },
  {
    id: "new-years-eve-party", name: "New Year’s Eve Party", kind: "Party invitation",
    description: "Electric lime, oversized club-poster lettering and a magenta orbital motif.",
    paper: "#232049", ink: "#fbf5eb", accent: "#e4ff7b",
    layers: [
      line("intro", 85, 110, 640, 55, 23, { ...small, ...left, accent: true }),
      line("heading", 80, 248, 840, 338, 160, { ...left, style: "display", lineHeight: .97 }),
      line("year", 85, 608, 465, 170, 149, { ...left, style: "display", accent: true, lineHeight: 1 }),
      line("date", 87, 916, 540, 65, 38, { ...left, style: "bold" }),
      line("time", 632, 916, 281, 65, 36, { ...left, style: "bold" }),
      line("venue", 87, 996, 820, 61, 29, { ...left, ...body }),
      line("message", 87, 1060, 820, 113, 27, { ...left, ...body }),
      line("name1", 87, 1221, 405, 76, 21, { ...left, ...small, label: "Host" }),
      line("tagline", 530, 1221, 375, 76, 21, { ...left, ...small, label: "RSVP" }),
    ],
    wording: {
      en: { intro: "ONE LAST DANCE", heading: "NEW YEAR’S\nEVE PARTY", year: "2027", date: "2026-12-31", time: "9 PM TILL LATE", venue: "The Terrace Room · Mumbai", message: "Music, midnight toasts and one last good story for the year.", name1: "HOSTED BY NOOR", tagline: "RSVP BY 27 DEC" },
      hi: { intro: "साल का आख़िरी जश्न", heading: "नए साल\nकी पार्टी", year: "2027", date: "2026-12-31", time: "रात ९ बजे से", venue: "द टैरेस रूम · मुंबई", message: "संगीत, जश्न और साल की एक आख़िरी याद।", name1: "मेज़बान नूर", tagline: "२७ दिसंबर तक बताएँ" },
    },
  },
  {
    id: "corporate-new-year", name: "Corporate New Year", kind: "Business greeting",
    description: "Ink-blue business stationery with precise architectural lines and an optional logo.",
    paper: "#142d3b", ink: "#f7f2e5", accent: "#bde2d5",
    photos: [{ id: "business-logo", label: "Business logo", role: "logo", x: 105, y: 128, width: 245, height: 110, radius: 0, fit: "contain" }],
    layers: [
      line("intro", 109, 315, 720, 56, 22, { ...left, ...small, accent: true }),
      line("heading", 104, 418, 790, 264, 122, { ...left, lineHeight: .98 }),
      line("year", 108, 703, 470, 165, 139, { ...left, accent: true, lineHeight: 1 }),
      line("message", 110, 917, 685, 136, 27, { ...left, ...body }),
      line("name1", 110, 1150, 746, 60, 29, { ...left, style: "bold", label: "Company name" }),
      line("tagline", 111, 1214, 746, 72, 22, { ...left, ...body, label: "Company details", accent: true }),
    ],
    wording: {
      en: { intro: "SEASON’S GREETINGS", heading: "Looking\nforward", year: "2027", message: "Thank you for your trust and partnership. We wish you a successful and rewarding year ahead.", name1: "Northline & Co.", tagline: "Strategy and design · Mumbai" },
      hi: { intro: "नव वर्ष की शुभकामनाएँ", heading: "आगे की\nओर", year: "2027", message: "आपके भरोसे और सहयोग के लिए धन्यवाद। आने वाला वर्ष आपके लिए सफल और सुखद हो।", name1: "नॉर्थलाइन एंड कंपनी", tagline: "रणनीति और डिज़ाइन · मुंबई" },
    },
  },
  {
    id: "fireworks-celebration", name: "Fireworks Celebration", kind: "Fireworks greeting",
    description: "Cascading gold fireworks above a waterfront skyline and a large serif year.",
    paper: "#08121e", ink: "#fff0d9", accent: "#f4ce8e",
    illustration: fullBleedIllustration("fireworks-celebration"),
    layers: [
      line("intro", 170, 472, 660, 54, 22, { ...small, accent: true }),
      line("year", 128, 540, 744, 259, 255, { lineHeight: 1, accent: true }),
      line("heading", 160, 801, 680, 112, 73, { style: "italic" }),
      line("message", 205, 942, 590, 89, 25, body),
      line("name1", 195, 1065, 610, 48, 21, { ...small, accent: true }),
    ],
    wording: {
      en: { intro: "THE SKY BELONGS TO TONIGHT", year: "2027", heading: "Happy New Year", message: "May the year ahead give you many more reasons to look up and celebrate.", name1: "CHEERS, MIRA & ARUN" },
      hi: { intro: "आज रात आसमान हमारे नाम", year: "2027", heading: "नव वर्ष की शुभकामनाएँ", message: "आने वाला साल आपको जश्न मनाने के ढेरों नए मौके दे।", name1: "सप्रेम, मीरा और अरुण" },
    },
  },
  {
    id: "new-year-memories", name: "New Year Memories", kind: "Personal photo greeting",
    description: "A mounted celebration photo on champagne paper with satin ribbon and brass stars.",
    paper: "#f1e3ce", ink: "#37261d", accent: "#794a28",
    illustration: fullBleedIllustration("new-year-memories"),
    photos: [{
      id: "new-year-photo", label: "Celebration photo", x: 120, y: 205, width: 760, height: 475,
      radius: 2, frame: 14, bottomFrame: 23, angle: -2,
      demo: "/design-studio/art/new-year-memories-demo.webp",
    }],
    layers: [
      line("intro", 140, 95, 720, 51, 21, { ...small, accent: true }),
      line("heading", 95, 744, 810, 156, 93, { style: "italic", lineHeight: .98 }),
      line("year", 265, 912, 470, 120, 108, { accent: true, lineHeight: 1 }),
      line("message", 175, 1071, 650, 90, 26, body),
      line("name1", 170, 1202, 660, 55, 21, { ...small, accent: true }),
    ],
    fallbackLayers: [
      line("intro", 145, 245, 710, 54, 22, { ...small, accent: true }),
      line("heading", 105, 369, 790, 238, 125, { style: "italic", lineHeight: .99 }),
      line("year", 165, 650, 670, 225, 183, { accent: true, lineHeight: 1 }),
      line("message", 172, 924, 656, 119, 30, body),
      line("name1", 170, 1133, 660, 60, 22, { ...small, accent: true }),
    ],
    wording: {
      en: { intro: "THE GOOD STUFF WE KEEP", heading: "More nights like this", year: "2027", message: "Here’s to the people and moments we’ll still be talking about next year.", name1: "WITH LOVE, MAYA" },
      hi: { intro: "दिल के करीब कुछ यादें", heading: "ऐसी रातें फिर आएँ", year: "2027", message: "उन अपनों और पलों के नाम जिनकी बातें अगले साल भी होंगी।", name1: "सप्रेम, माया" },
    },
  },
];

export function studioThumbnail(id: string) {
  return "/design-studio/previews/" + id + ".webp";
}

const emptyWording: Wording = { intro: "", heading: "", year: "", name1: "", date: "", time: "", venue: "", message: "", tagline: "" };

export function studioWording(template: StudioTemplate, language: WeddingDraft["language"]): Wording {
  return { ...emptyWording, ...template.wording[language] };
}

export function studioDraft(template: StudioTemplate, language: WeddingDraft["language"] = "en"): WeddingDraft {
  return {
    ...studioWording(template, language), templateId: template.id, occasion: "Wedding", language,
    paper: template.paper, ink: template.ink, accent: template.accent, font: "serif", textScale: 1,
    name2: "", eventSubtitle: "",
  };
}

export function selectStudioTemplate(previous: WeddingDraft, from: StudioTemplate, to: StudioTemplate): WeddingDraft {
  if (from.id === to.id) return previous;
  const next = studioDraft(to, previous.language);
  const keys = Object.keys(emptyWording) as SeasonalField[];
  for (const key of keys) {
    const value = previous[key];
    if (value !== undefined && value !== from.wording.en[key] && value !== from.wording.hi[key] &&
      (value !== "" || key in from.wording.en)) next[key] = value;
  }
  return { ...next, font: previous.font, textScale: previous.textScale };
}
