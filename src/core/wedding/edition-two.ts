import type { Occasion, WeddingTemplate } from "./catalog";
import { centre, editionTemplate, layer, left, round, type Placement, type WeddingEdition } from "./edition-layout";
import type { WeddingTextLayer } from "./premium";

const art = "/wedding/collection-two/";
const entry = (id: string, name: string, occasion: Occasion, motif: WeddingTemplate["motif"],
  paper: string, ink: string, accent: string, description: string, edition: WeddingEdition, withArt = true) =>
  editionTemplate(id, name, occasion, motif, paper, ink, accent, description, edition,
    withArt ? { src: art + id + ".webp", width: 1060, height: 1484 } : undefined);

const small = (place: Placement, y: number, size = 19, tracking = 2) =>
  layer("intro", "Intro / family names", place, y, 44, size, "mono", true, tracking);
const event = (place: Placement, y: number, height: number, size: number,
  style?: WeddingTextLayer["style"], accent = false, tracking = 0) =>
  layer("heading", "Event title", place, y, height, size, style, accent, tracking);
const names = (place: Placement, y: number, height: number, size: number, style?: WeddingTextLayer["style"]) =>
  layer("couple", "Names", place, y, height, size, style);
const date = (place: Placement, y: number, size = 26, style: WeddingTextLayer["style"] = "mono") =>
  layer("date", "Date", place, y, 54, size, style);
const time = (place: Placement, y: number, size = 21) => layer("time", "Time", place, y, 42, size, "sans", true);
const venue = (place: Placement, y: number, size = 29) => layer("venue", "Venue", place, y, 63, size);
const note = (place: Placement, y: number, style: WeddingTextLayer["style"] = "italic", size = 24) => [
  layer("message", "Invitation message", place, y, 81, size, style),
  layer("tagline", "Extra note / tagline", place, y + 86, 48, 19, "sans", true),
];

const cinema = left(520, 400);
const courtyard = centre(736);
const rhythm = left(135, 750);
const rhythmDetails = left(135, 460);
const neon = left(110, 735);
const neonDetails = left(114, 636);
const disco = centre(710);
const deco = centre(670);
const luxury = centre(685);
const garden = left(455, 462);
const ballroom = centre(742);
const column = left(545, 372);
const cover = centre(828);

export const WEDDING_EDITION_TWO = [
  entry("bollywood-glamour", "Bollywood Glamour", "Sangeet", "stars", "#4d1324", "#fff2da", "#ffd592",
    "A cinematic sangeet poster with a spotlight, a crimson sari and lettered film credits.", {
      layers: [event(centre(832), 112, 200, 124, "display", true, 2), small(cinema, 376), names(cinema, 454, 112, 61),
        date(cinema, 600, 29, "bold"), time(cinema, 654, 27), venue(cinema, 705, 32), ...note(cinema, 806, "sans", 27)],
      rules: [{ x: 520, y: 590, length: 395 }, { x: 520, y: 973, length: 75 }], photo: round(735, 1000),
      sample: {
        title: ["BOLLYWOOD SANGEET", "फ़िल्मी संगीत संध्या"],
        intro: ["ONE NIGHT ONLY", "एक ख़ास शाम"], venue: ["Aangan Theatre, Mumbai", "आँगन थिएटर, मुंबई"],
        time: ["7:30 pm · performances", "शाम ७:३० बजे · प्रस्तुतियाँ"],
        message: ["Dress for the spotlight. Stay for the dance floor.", "सितारों की तरह सजें और हमारे साथ नाचें।"], date: "2027-02-12",
      },
    }),
  entry("royal-sangeet", "Royal Sangeet", "Sangeet", "palace", "#112d37", "#fff0dc", "#f9cd8c",
    "An illuminated palace courtyard with painted sitar and tabla beneath an ink-teal sky.", {
      layers: [small(courtyard, 104), event(courtyard, 162, 145, 101, "italic", true), names(courtyard, 315, 129, 81),
        date(centre(380, 115), 522), time(centre(380, 505), 529), venue(courtyard, 596, 32), ...note(courtyard, 687)],
      rules: [{ x: 176, y: 483, length: 648 }, { x: 500, y: 512, length: 67, vertical: true }],
      photo: round(415, 801),
      sample: {
        title: ["Royal Sangeet", "शाही संगीत संध्या"], intro: ["AN EVENING OF MUSIC & DANCE", "संगीत और नृत्य की शाम"],
        venue: ["Surya Chowk, Udaipur", "सूर्य चौक, उदयपुर"], time: ["7:00 pm onwards", "शाम ७ बजे से"],
        message: ["Join our families for music, dancing and dinner.", "संगीत, नृत्य और रात्रिभोज में हमारे साथ शामिल हों।"], date: "2027-02-12",
      },
    }),
  entry("rhythm-and-lights", "Rhythm & Lights", "Sangeet", "stars", "#f8ecd1", "#36165a", "#591e69",
    "A tactile screenprinted sangeet poster in vermilion, violet and chartreuse.", {
      layers: [small(rhythm, 229, 23), event(rhythm, 271, 176, 133, "display"), names(rhythm, 486, 108, 64, "bold"),
        date(rhythmDetails, 627, 29, "bold"), time(rhythmDetails, 684), venue(rhythmDetails, 742, 29),
        ...note(rhythmDetails, 835, "sans")],
      rules: [{ x: 135, y: 599, length: 445 }, { x: 135, y: 1014, length: 112 }], photo: round(113, 1037),
      sample: {
        title: ["SANGEET NIGHT", "संगीत की रात"], intro: ["MUSIC. MOVES. REPEAT.", "संगीत, नृत्य और मस्ती"],
        venue: ["Rang Studio, New Delhi", "रंग स्टूडियो, नई दिल्ली"], time: ["8:00 pm · first performance", "रात ८ बजे · पहली प्रस्तुति"],
        message: ["Come for the performances. Stay for the last song.", "प्रस्तुतियाँ देखने आएँ और आख़िरी गीत तक साथ रहें।"], date: "2027-02-12",
      },
    }),
  entry("neon-nights", "Neon Nights", "DJ Night & Cocktail", "stars", "#100d34", "#f7f0ff", "#92f2ff",
    "Electric violet and cyan light trails surround a club-style DJ night layout.", {
      layers: [small(neon, 369, 21, 3), event(neon, 428, 174, 126, "display", true, 3), names(neon, 642, 100, 63, "bold"),
        layer("numericDate", "Date", neonDetails, 784, 62, 45, "mono"),
        time(left(540, 266), 794, 27), venue(neonDetails, 873, 36), ...note(neonDetails, 960, "sans", 27)],
      rules: [{ x: 110, y: 763, length: 645 }, { x: 110, y: 1123, length: 90 }], photo: round(756, 1089),
      sample: {
        title: ["DJ NIGHT", "डीजे नाइट"], intro: ["AFTER DARK WITH", "रात की महफ़िल"],
        venue: ["The Signal Room, Bengaluru", "सिग्नल रूम, बेंगलुरु"], time: ["9:30 pm onwards", "रात ९:३० बजे से"],
        message: ["Join us after dark for a night on the dance floor.", "रात की इस डांस पार्टी में हमारे साथ शामिल हों।"], date: "2027-02-13",
      },
    }),
  entry("disco-fever", "Disco Fever", "DJ Night & Cocktail", "stars", "#2a1325", "#fff5ed", "#ffd1ba",
    "A large mirrored disco ball in warm seventies film colours above a bold party title.", {
      layers: [small(disco, 598, 20, 3), event(disco, 649, 143, 105, "display", true, 2),
        names(disco, 802, 101, 65, "italic"), date(centre(344, 145), 941, 23),
        time(centre(280, 562), 947), venue(disco, 1002, 29), ...note(disco, 1072, "sans")],
      rules: [{ x: 193, y: 921, length: 614 }, { x: 522, y: 948, length: 42, vertical: true }], photo: round(729, 1152),
      sample: {
        title: ["DISCO FEVER", "डिस्को की रात"], intro: ["A WEDDING DISCO", "शादी की डिस्को पार्टी"],
        venue: ["Mirror Room, Mumbai", "मिरर रूम, मुंबई"], time: ["9:00 pm onwards", "रात ९ बजे से"],
        message: ["Bring your best moves. Sequins welcome.", "अपने पसंदीदा अंदाज़ में आइए और खुलकर नाचिए।"], date: "2027-02-13",
      },
    }),
  entry("cocktail-affair", "Cocktail Affair", "DJ Night & Cocktail", "arch", "#171315", "#fff0d7", "#edc27a",
    "Engraved gold Art Deco lines and a cocktail coupe on matte black paper.", {
      layers: [event(deco, 286, 142, 74, undefined, true, 1), small(deco, 450, 19, 2),
        names(deco, 504, 122, 76, "italic"), date(deco, 686), time(deco, 747), venue(deco, 815, 30), ...note(deco, 915)],
      rules: [{ x: 442, y: 664, length: 116 }], photo: { ...round(435, 1112), width: 130, height: 130, radius: 65 },
      sample: {
        title: ["Cocktail Affair", "कॉकटेल की शाम"], intro: ["RAISE A GLASS WITH", "हमारे साथ जश्न मनाएँ"],
        venue: ["The Brass Bar, New Delhi", "ब्रास बार, नई दिल्ली"], time: ["7:30 pm · cocktails", "शाम ७:३० बजे · कॉकटेल"],
        message: ["Cocktails, small plates and music into the evening.", "कॉकटेल, हल्के व्यंजन और संगीत की शाम।"], date: "2027-02-13",
      },
    }),
  entry("midnight-luxury", "Midnight Luxury", "Reception", "botanical", "#131313", "#fff3df", "#eac07e",
    "Organic gold-leaf ginkgo sprays on fine black paper for a formal evening reception.", {
      layers: [small(luxury, 239, 18, 2), names(luxury, 330, 176, 110), event(luxury, 520, 94, 59, "italic", true),
        date(centre(342, 155), 728), time(centre(321, 524), 734), venue(luxury, 810, 36), ...note(luxury, 944)],
      rules: [{ x: 172, y: 690, length: 656 }, { x: 500, y: 726, length: 61, vertical: true },
        { x: 172, y: 902, length: 656 }], photo: round(744, 1056),
      sample: {
        title: ["Wedding Reception", "विवाह स्वागत समारोह"], intro: ["IN CELEBRATION OF", "विवाह के उपलक्ष्य में"],
        venue: ["The Aurum Room, New Delhi", "ऑरम रूम, नई दिल्ली"], time: ["8:00 pm onwards", "रात ८ बजे से"],
        message: ["Please join us for dinner and an evening of celebration.", "रात्रिभोज और विवाह के उत्सव में सादर आमंत्रित हैं।"], date: "2027-02-15",
      },
    }),
  entry("champagne-garden", "Champagne Garden", "Reception", "botanical", "#eee4d1", "#49342b", "#62453a",
    "An antique botanical column with painted ivory roses and warm champagne paper.", {
      layers: [small(garden, 155, 17, 1), event(garden, 218, 139, 71, "italic"),
        layer("name1Join", "First name", garden, 384, 97, 73), layer("name2", "Second name", garden, 480, 94, 73),
        date(garden, 660, 25, "bold"), time(garden, 720), venue(garden, 777, 28), ...note(garden, 884)],
      rules: [{ x: 455, y: 613, length: 363 }], photo: round(701, 1088),
      sample: {
        title: ["Garden Reception", "उद्यान में स्वागत समारोह"], intro: ["PLEASE CELEBRATE WITH", "आपका सादर आमंत्रण"],
        venue: ["Gulmohar Terrace, Pune", "गुलमोहर टेरेस, पुणे"], time: ["5:00 pm · garden drinks", "शाम ५ बजे · स्वागत पेय"],
        message: ["Join us for garden drinks and dinner at dusk.", "साँझ के स्वागत और रात्रिभोज में पधारें।"], date: "2027-02-15",
      },
    }),
  entry("the-grand-reception", "The Grand Reception", "Reception", "arch", "#38251b", "#fff3e2", "#f6d594",
    "A chandelier-lit heritage ballroom fades into a formal evening invitation.", {
      layers: [small(ballroom, 649), event(ballroom, 697, 108, 78, undefined, true), names(ballroom, 819, 104, 64, "italic"),
        date(centre(382, 134), 966), time(centre(354, 535), 972), venue(ballroom, 1026, 30), ...note(ballroom, 1104)],
      rules: [{ x: 199, y: 943, length: 602 }, { x: 523, y: 972, length: 44, vertical: true }],
      photo: round(733, 334),
      sample: {
        title: ["The Grand Reception", "भव्य विवाह स्वागत समारोह"], intro: ["THE PLEASURE OF YOUR COMPANY", "आपकी उपस्थिति सादर प्रार्थनीय है"],
        venue: ["The Imperial Ballroom, Kolkata", "इम्पीरियल बॉलरूम, कोलकाता"], time: ["8:00 pm · dinner follows", "रात ८ बजे · उसके बाद रात्रिभोज"],
        message: ["Please join our families for an evening in honour of the newlyweds.", "नवविवाहित जोड़े के सम्मान में आयोजित संध्या में सादर पधारें।"], date: "2027-02-15",
      },
    }),
  entry("modern-romance", "Modern Romance", "Reception", "arch", "#efeae3", "#2d2326", "#7f2444",
    "A contemporary editorial reception card in cherry and stone with an optional portrait.", {
      layers: [small(cover, 85, 19, 2), event(cover, 144, 152, 105, undefined, true),
        layer("name1Join", "First name", column, 376, 110, 78), layer("name2", "Second name", column, 488, 103, 78),
        date(column, 666, 28, "bold"), time(column, 729, 26), venue(column, 782, 32),
        ...note(column, 869, "sans", 27)],
      rules: [{ x: 84, y: 326, length: 832 }, { x: 523, y: 374, length: 669, vertical: true },
        { x: 84, y: 1106, length: 832 }],
      noPhotoLayers: [small(cover, 109, 19, 3), event(cover, 175, 125, 84, undefined, true),
        layer("name1", "First name", cover, 358, 159, 134),
        layer("separator", "Separator", cover, 523, 66, 47, "italic", true),
        layer("name2", "Second name", cover, 594, 159, 134),
        date(centre(373, 87), 854, 30), time(centre(373, 539), 860, 27), venue(cover, 928, 37), ...note(cover, 1023, "sans", 27)],
      noPhotoRules: [{ x: 84, y: 327, length: 832 }, { x: 84, y: 813, length: 832 }, { x: 500, y: 849, length: 64, vertical: true },
        { x: 84, y: 1204, length: 832 }],
      photo: { id: "primary", label: "Couple photo", x: 84, y: 374, width: 417, height: 663, radius: 0, demo: art + "modern-romance-demo.webp" },
      sample: {
        title: ["The Reception", "विवाह स्वागत समारोह"], intro: ["AN EVENING IN THEIR HONOUR", "उनके सम्मान में एक शाम"],
        venue: ["The Terrace Room, Mumbai", "टेरेस रूम, मुंबई"], time: ["7:30 pm onwards", "शाम ७:३० बजे से"],
        message: ["Come for dinner, dancing and a toast to the newlyweds.", "रात्रिभोज, नृत्य और नवविवाहित जोड़े का जश्न मनाने आइए।"], date: "2027-02-15",
      },
    }, false),
];

