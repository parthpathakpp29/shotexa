import type { WeddingDraft, WeddingTemplate } from "./catalog";
import type { ModernLayout, PhotoSlot } from "./modern";
import type { WeddingTextLayer } from "./premium";

/** The six remaining approved references. Coordinates use the shared 1000 × 1400 page. */
export const MORE_MODERN_TEMPLATES: WeddingTemplate[] = [
  { id: "colourful-mehndi", name: "Colourful Mehndi", occasion: "Mehndi", motif: "paisley", paper: "#d5f51b", ink: "#06492c", accent: "#cd0056", flower: "#cd0056", premium: true, modern: true, description: "Electric lime and hot pink, oversized split lettering, a paisley flourish and one large celebration photograph." },
  { id: "we-do-wedding", name: "We Do!", occasion: "Wedding", motif: "lotus", paper: "#fbe8df", ink: "#540718", accent: "#b7070b", flower: "#b7070b", premium: true, modern: true, description: "An exuberant red announcement, a wide rounded photograph and a bold date strip on blush paper." },
  { id: "olive-forever", name: "Olive Forever", occasion: "Wedding", motif: "botanical", paper: "#efe6d5", ink: "#55582d", accent: "#b69652", flower: "#fffaf0", premium: true, modern: true, description: "An olive date column, original jasmine artwork and a large rounded portrait above an elegant information card." },
  { id: "rose-vows", name: "Rose Vows", occasion: "Wedding", motif: "lotus", paper: "#f1d8d4", ink: "#530717", accent: "#d39b9c", flower: "#fff4e7", premium: true, modern: true, description: "Burgundy names, a blush date panel, a lotus medallion and a full-height portrait in a rose editorial grid." },
  { id: "editorial-triptych", name: "Editorial Triptych", occasion: "Save the Date", motif: "arch", paper: "#f7f1e7", ink: "#28150e", accent: "#780c12", flower: "#c4a482", premium: true, modern: true, description: "Three independently replaceable portrait columns with a sweeping editorial heading and oversized numeric date." },
  { id: "warm-mosaic", name: "Warm Mosaic", occasion: "Wedding", motif: "stars", paper: "#eedcc0", ink: "#492414", accent: "#ac7849", flower: "#f9ecd6", premium: true, modern: true, description: "A warm brown collage with two independent photos, stacked names, a statement date and interlocking rounded cards." },
];
const text = (field: WeddingTextLayer["field"], label: string, x: number, y: number, width: number, height: number, max: number, style?: WeddingTextLayer["style"], extra: Partial<WeddingTextLayer> = {}): WeddingTextLayer =>
  ({ field, label, x, y, width, height, max, min: 22, style, lineHeight: 1.15, ...extra });
const photo = (id: string, label: string, x: number, y: number, width: number, height: number, radius = 0, demo = "/wedding/demos/wedding.webp"): PhotoSlot =>
  ({ id, label, x, y, width, height, radius, demo });

export function moreModernLayout(id: string): ModernLayout {
  switch (id) {
    case "colourful-mehndi": return { photos: [{...photo("primary", "Celebration photo", 0, 400, 1000, 675),demoCrop:{zoom:1,x:50,y:0}}], layers: [
      text("intro", "Intro line", 28, 42, 272, 190, 65, "display", { align: "left", lineHeight: 1.03 }),
      text("heading", "Event title", 322, 20, 640, 185, 180, "display", { accent: true, lineHeight: 1, widthScale: 1.15 }),
      text("eventSubtitle", "Event subtitle", 405, 205, 557, 180, 180, "display", { accent: true, lineHeight: 1, widthScale: 1.18 }),
      text("couple", "Couple names", 30, 1100, 300, 195, 68, "display", { align: "left", min: 24, lineHeight: 1.05 }),
      text("day", "Day", 390, 1100, 235, 105, 98, "bold", { color: "paper", lineHeight: 1 }),
      text("monthYear", "Month and year", 390, 1210, 235, 78, 33, "bold", { color: "paper" }),
      text("time", "Time", 708, 1100, 260, 78, 58, "display", { align: "left" }),
      text("venue", "Venue", 708, 1190, 260, 110, 34, "display", { align: "left", lineHeight: 1.15 }),
      text("tagline", "Tagline", 30, 1304, 940, 30, 24, "bold"),
      text("message", "Message", 35, 1347, 930, 34, 25, "sans", { color: "paper" }),
    ] };
    case "we-do-wedding": return { photos: [{...photo("primary", "Wedding photo", 22, 405, 956, 550, 105),demoCrop:{zoom:1,x:50,y:0}}], layers: [
      text("intro", "Intro line", 45, 30, 725, 65, 48, "bold", { align: "left" }),
      text("heading", "Event title", 25, 110, 950, 275, 255, "display", { accent: true, lineHeight: 1, widthScale: 1.18 }),
      text("couple", "Couple names", 42, 975, 920, 105, 83, "bold", { align: "left", min: 26 }),
      text("date", "Date", 62, 1100, 575, 75, 51, "bold", { color: "paper", align: "left" }),
      text("time", "Time", 688, 1100, 245, 75, 51, "bold", { color: "paper" }),
      text("venue", "Venue", 45, 1200, 910, 74, 36, "bold", { align: "left" }),
      text("message", "Message", 45, 1301, 910, 47, 34, "bold", { accent: true, align: "left" }),
      text("tagline", "Tagline", 45, 1352, 910, 30, 23, "sans", { align: "left" }),
    ] };
    case "olive-forever": return { photos: [photo("primary", "Garden portrait", 342, 22, 636, 925, 34)], layers: [
      text("day", "Day", 48, 55, 254, 235, 224, undefined, { color: "paper", min: 60, lineHeight: 1 }),
      text("monthYear", "Month and year", 53, 323, 244, 108, 43, undefined, { color: "paper" }),
      text("tagline", "Tagline", 53, 780, 244, 145, 36, undefined, { lineHeight: 1.2 }),
      text("intro", "Intro line", 65, 980, 870, 34, 24, "sans", { align: "left" }),
      text("couple", "Couple names", 65, 1020, 870, 128, 100, undefined, { align: "left", min: 27, lineHeight: 1.05 }),
      text("heading", "Event title", 65, 1160, 870, 37, 25, "sans", { align: "left" }),
      text("weekdayTime", "Day and time", 65, 1210, 870, 51, 36, undefined, { align: "left" }),
      text("venue", "Venue", 65, 1270, 870, 68, 34, undefined, { align: "left" }),
      text("message", "Message", 65, 1342, 870, 35, 24, "sans", { align: "left" }),
    ] };
    case "rose-vows": return { photos: [photo("primary", "Wedding portrait", 8, 310, 650, 870, 32)], layers: [
      text("intro", "Intro line", 60, 38, 880, 45, 25, "sans", { color: "paper" }),
      text("couple", "Couple names", 45, 102, 910, 130, 107, undefined, { color: "paper", min: 27, lineHeight: 1.05 }),
      text("day", "Day", 690, 360, 278, 250, 235, undefined, { min: 60, lineHeight: 1 }),
      text("monthYear", "Month and year", 690, 628, 278, 88, 41),
      text("heading", "Event title", 693, 1000, 272, 110, 34, undefined, { min: 23 }),
      text("weekdayTime", "Day and time", 48, 1212, 904, 53, 36),
      text("venue", "Venue", 48, 1274, 904, 65, 34),
      text("message", "Message", 55, 1345, 890, 33, 23, "sans"),
      text("tagline", "Tagline", 60, 250, 880, 30, 23, "italic", { color: "paper" }),
    ] };
    case "editorial-triptych": return { photos: [
      {...photo("primary", "Portrait photo", 15, 300, 300, 500),demoCrop:{zoom:1.8,x:70,y:18}},
      photo("detail", "Couple photo", 326, 300, 348, 500),
      photo("memory", "Detail photo", 685, 300, 300, 500, 0, "/wedding/demos/detail.webp"),
    ], layers: [
      text("intro", "Intro line", 55, 22, 890, 34, 24, "sans"),
      text("heading", "Event title", 28, 80, 944, 165, 126, undefined, { min: 28, lineHeight: 1 }),
      text("numericDate", "Date", 24, 852, 952, 208, 177, undefined, { accent: true, min: 37, lineHeight: 1 }),
      text("couple", "Couple names", 60, 1110, 880, 113, 87, "italic", { min: 27, lineHeight: 1.1 }),
      text("venue", "Venue", 80, 1240, 840, 59, 31, "sans"),
      text("time", "Time", 150, 1302, 700, 33, 24, "sans"),
      text("message", "Message", 90, 1345, 820, 33, 24, "sans"),
      text("tagline", "Tagline", 55, 253, 890, 30, 22, "italic"),
    ] };
    case "warm-mosaic": return { photos: [
      photo("primary", "Couple portrait", 447, 8, 545, 1012, 29),
      photo("detail", "Wedding detail", 8, 565, 430, 455, 29, "/wedding/demos/detail.webp"),
    ], layers: [
      text("name1", "First name", 38, 64, 370, 120, 105, undefined, { align: "left", min: 25, lineHeight: 1.05 }),
      text("separator", "Separator", 40, 187, 366, 77, 69, "italic", { align: "left" }),
      text("name2", "Second name", 38, 267, 370, 122, 105, undefined, { align: "left", min: 25, lineHeight: 1.05 }),
      text("heading", "Event title", 37, 445, 372, 66, 27, "sans"),
      text("intro", "Intro line", 37, 512, 372, 30, 22, "sans"),
      text("day", "Day", 35, 1050, 392, 200, 196, undefined, { color: "paper", min: 60, lineHeight: 1 }),
      text("monthYear", "Month and year", 35, 1270, 392, 70, 45, undefined, { color: "paper" }),
      text("weekdayTime", "Day and time", 505, 1065, 440, 80, 43),
      text("venue", "Venue", 500, 1185, 450, 105, 36),
      text("message", "Message", 500, 1310, 450, 35, 24, "sans"),
      text("tagline", "Tagline", 500, 1350, 450, 30, 22, "italic"),
    ] };
    default: throw new Error("Unknown modern template: " + id);
  }
}

export function moreModernWording(id: string, language: "en" | "hi"): Partial<WeddingDraft> | undefined {
  const hi = language === "hi";
  const invitation = { intro: "", eventSubtitle: "", tagline: "", message: hi ? "सपरिवार पधारकर आशीर्वाद दें" : "Join us for our wedding" };
  switch (id) {
    case "colourful-mehndi": return { intro: hi ? "रंगों में\nरंग जाएँ" : "LET’S GET\nCOLOURFUL", heading: hi ? "मेहंदी" : "MEH", eventSubtitle: hi ? "समारोह" : "NDI", tagline: "", message: hi ? "रंगीन परिधान में पधारें" : "COLOURFUL ATTIRE ENCOURAGED", date: "2027-02-19", time: hi ? "शाम ४ बजे" : "4 PM", venue: hi ? "द पाम हाउस, उदयपुर" : "THE PALM HOUSE, UDAIPUR" };
    case "we-do-wedding": return { ...invitation, intro: hi ? "शुभ घड़ी आ गई!" : "IT’S HAPPENING!", heading: hi ? "शुभ विवाह!" : "WE DO!", date: "2027-02-26", time: hi ? "शाम ७ बजे" : "7 PM", venue: hi ? "सिटी पैलेस लॉन्स, उदयपुर" : "CITY PALACE LAWNS, UDAIPUR" };
    case "olive-forever": return { ...invitation, heading: hi ? "हमारा शुभ विवाह" : "WE’RE GETTING MARRIED", tagline: hi ? "एक नए\nसफर की\nशुरुआत" : "FOREVER\nSTARTS\nHERE", date: "2027-02-24", time: hi ? "शाम ६ बजे" : "6 PM", venue: hi ? "द बनयान हाउस, उदयपुर" : "The Banyan House, Udaipur", message: "" };
    case "rose-vows": return { ...invitation, intro: hi ? "परिवार के स्नेह और आशीर्वाद के साथ" : "TOGETHER WITH OUR FAMILIES", heading: hi ? "हम साथ हैं" : "WE SAY YES", date: "2027-02-26", time: hi ? "शाम ७ बजे" : "7 PM", venue: hi ? "सिटी पैलेस लॉन्स, उदयपुर" : "CITY PALACE LAWNS, UDAIPUR", message: "" };
    case "editorial-triptych": return { ...invitation, heading: hi ? "शुभ दिन याद रखें" : "SAVE THE DATE", date: "2027-02-21", time: "", venue: hi ? "उदयपुर, भारत" : "UDAIPUR, INDIA", message: hi ? "औपचारिक निमंत्रण शीघ्र भेजेंगे" : "INVITATION TO FOLLOW" };
    case "warm-mosaic": return { ...invitation, heading: hi ? "हमारा शुभ विवाह" : "WE’RE GETTING MARRIED", date: "2027-01-23", time: hi ? "शाम ६ बजे" : "6 PM", venue: hi ? "बाग-ए-गुल फार्महाउस, लखनऊ" : "Bagh-e-Gul Farmhouse, Lucknow", message: "" };
  }
}

const lotus = (x: number, y: number, size: number, ink: string) => '<g transform="translate(' + x + ' ' + y + ') scale(' + size + ')" fill="none" stroke="' + ink + '" stroke-width="2">' + [-55, -28, 0, 28, 55].map(a => '<path d="M0 0Q-50-45 0-115Q50-45 0 0Z" transform="rotate(' + a + ')"/>').join("") + '<path d="M-95 8Q0 42 95 8"/></g>';
const rect = (x: number, y: number, w: number, h: number, radius: number, fill: string) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + radius + '" fill="' + fill + '"/>';
/** Original SVG decoration only. Photographs and invitation text are drawn as separate layers. */
export function moreModernBackground(id: string, { paper, ink, accent }: { paper: string; ink: string; accent: string }): string | undefined {
  let art: string;
  switch (id) {
    case "colourful-mehndi": {
      const petals = Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6, r = i % 2 ? 117 : 106; return (508 + Math.cos(a) * r) + ',' + (1194 + Math.sin(a) * r); }).join(' ');
      art = '<path d="M350 1097V1300M663 1097V1300" stroke="' + ink + '" stroke-width="2"/>' + '<polygon points="' + petals + '" fill="' + accent + '"/>' + rect(18, 1340, 964, 47, 0, ink) + '<path d="M36 267L259 237" stroke="' + accent + '" stroke-width="7"/>';
      art += '<g transform="translate(245 312) rotate(-30) scale(.52)"><path d="M0 45C-90-15-75-150 15-135C105-118 48-55 90-28C154 16 40 119 0 45Z" fill="' + ink + '"/><path d="M0 18C-46-27-35-87 10-74C54-61 20-30 43-8" fill="none" stroke="' + paper + '" stroke-width="4"/>' + [0, 60, 120, 180, 240, 300].map(a => '<ellipse cy="-20" rx="11" ry="29" fill="' + accent + '" transform="rotate(' + a + ')"/>').join('') + '</g>';
      break;
    }
    case "we-do-wedding": art = rect(42, 1090, 916, 96, 0, accent) + '<path d="M654 1106V1168M45 1290H955M570 74H805" stroke="' + ink + '" stroke-width="2"/>' + lotus(886, 96, .48, accent); break;
    case "olive-forever": {
      art = rect(22, 22, 306, 450, 34, ink) + rect(22, 486, 306, 461, 34, '#faf3e7') + rect(22, 960, 956, 418, 34, '#faf3e7') + '<path d="M125 309H225M65 1152H185" stroke="' + accent + '" stroke-width="3"/>';
      art += '<g transform="translate(82 742)" stroke="' + ink + '" stroke-width="2" fill="none"><path d="M0 0Q80-95 151-218"/>' + [0, 1, 2, 3, 4].map(i => '<path d="M' + (25 + i * 25) + ' ' + (-32 - i * 35) + 'q-42-3-39-34q30-8 39 34" fill="' + ink + '" opacity=".5"/>').join('') + '</g>';
      art += [[154, 640], [197, 593], [125, 692]].map(([x, y]) => '<g transform="translate(' + x + ' ' + y + ')" stroke="' + accent + '" stroke-width="1">' + [0, 72, 144, 216, 288].map(a => '<ellipse cy="-16" rx="10" ry="22" fill="#fffdf4" transform="rotate(' + a + ')"/>').join('') + '<circle r="5" fill="' + accent + '"/></g>').join('');
      break;
    }
    case "rose-vows": art = rect(8, 8, 984, 290, 32, ink) + rect(670, 310, 322, 435, 32, accent) + rect(670, 757, 322, 423, 32, '#fff2e2') + rect(8, 1192, 984, 200, 32, '#fff2e2') + lotus(831, 950, .85, ink); break;
    case "editorial-triptych": art = '<path d="M335 1089H665" stroke="' + accent + '" stroke-width="1.5"/>'; break;
    case "warm-mosaic": art = '<defs><linearGradient id="warm-paper" x2="0" y2="1"><stop stop-color="' + paper + '"/><stop offset="1" stop-color="#f8ead2"/></linearGradient></defs>' + rect(8, 8, 430, 548, 29, 'url(#warm-paper)') + rect(8, 1028, 460, 364, 29, ink) + rect(477, 1028, 515, 364, 29, 'url(#warm-paper)') + '<path d="M82 422H355M560 1167H910" stroke="' + ink + '" stroke-width="1.5"/><path d="M218 413L224 422L218 431L212 422Z" fill="' + accent + '"/>'; break;
    default: return undefined;
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1400" viewBox="0 0 1000 1400">' + rect(0, 0, 1000, 1400, 0, paper) + art + '</svg>';
}
