import type { Occasion, WeddingTemplate } from "./catalog";
import { centre, editionTemplate, layer, left, round, type Placement, type WeddingEdition } from "./edition-layout";
import type { WeddingTextLayer } from "./premium";

const artworkRoot = "/wedding/collection-three/";
function entry(id: string, name: string, occasion: Occasion, motif: WeddingTemplate["motif"],
  paper: string, ink: string, accent: string, description: string, edition: WeddingEdition, illustrated = true) {
  return editionTemplate(id, name, occasion, motif, paper, ink, accent, description, edition,
    illustrated ? { src: artworkRoot + id + ".webp", width: 1060, height: 1484 } : undefined);
}
const intro = (place: Placement, y: number, size = 23, tracking = 2) =>
  layer("intro", "Intro / family names", place, y, 50, size, "mono", true, tracking);
const title = (place: Placement, y: number, height: number, size: number, style?: WeddingTextLayer["style"]) =>
  layer("heading", "Event title", place, y, height, size, style, true);
const names = (place: Placement, y: number, height: number, size: number, style?: WeddingTextLayer["style"]) =>
  layer("couple", "Names", place, y, height, size, style);
const date = (place: Placement, y: number, size = 32) => layer("date", "Date", place, y, 61, size);
const time = (place: Placement, y: number, size = 26) => layer("time", "Time", place, y, 54, size, "sans", true);
const venue = (place: Placement, y: number, size = 30) => layer("venue", "Venue", place, y, 80, size);
const closing = (place: Placement, y: number, size = 26) => [
  layer("message", "Invitation message", place, y, 80, size, "italic"),
  layer("tagline", "Extra note / tagline", place, y + 82, 47, 21, "sans", true),
];

const roka = left(365, 548);
const ring = centre(740);
const forever = left(89, 289);
const foreverWide = centre(817);
const story = left(234, 675);
const calendar = left(103, 793);
const welcome = centre(660);
const garden = centre(694, 167);
const itinerary = left(91, 515);

export const WEDDING_EDITION_THREE = [
  entry("royal-roka", "Royal Roka", "Engagement & Roka", "paisley", "#f4e5cd", "#3f1520", "#672035",
    "A burgundy ornamental textile panel alongside fine ivory paper and formal roka lettering.", {
      layers: [intro(roka, 166, 21, 1), title(roka, 231, 99, 68, "italic"),
        layer("name1Join", "First name", roka, 340, 112, 89), layer("name2", "Second name", roka, 460, 118, 97),
        date(roka, 650), time(roka, 715), venue(roka, 773), ...closing(roka, 893)],
      rules: [{ x: 365, y: 617, length: 472 }, { x: 365, y: 1050, length: 95 }], photo: round(745, 1051),
      sample: {
        title: ["The Roka", "रोका समारोह"], intro: ["WITH OUR FAMILIES", "परिवारों के साथ"],
        venue: ["Kesar Haveli, Chandigarh", "केसर हवेली, चंडीगढ़"], time: ["12:00 noon · lunch follows", "दोपहर १२ बजे · उसके बाद भोजन"],
        message: ["Please join us as our families celebrate our roka.", "हमारे परिवारों के साथ रोका समारोह में सादर पधारें।"], date: "2027-01-24",
      },
    }),
  entry("the-ring-ceremony", "The Ring Ceremony", "Engagement & Roka", "lotus", "#f4e7d8", "#503229", "#725045",
    "A pair of hand-illustrated rings on champagne silk with quiet, formal lettering.", {
      layers: [intro(centre(650, 145), 157, 20, 2), title(ring, 210, 126, 77, "italic"), names(ring, 350, 144, 100),
        date(centre(356, 126), 568, 31), time(centre(340, 528), 571), venue(ring, 645, 31), ...closing(ring, 754)],
      rules: [{ x: 168, y: 540, length: 664 }, { x: 500, y: 562, length: 65, vertical: true }], photo: round(726, 1016),
      sample: {
        title: ["The Ring Ceremony", "सगाई समारोह"], intro: ["PLEASE CELEBRATE WITH US", "हमारी खुशियों में शामिल हों"],
        venue: ["The Ivory Room, New Delhi", "आइवरी रूम, नई दिल्ली"], time: ["5:30 pm · ring exchange", "शाम ५:३० बजे · अंगूठी की रस्म"],
        message: ["Join us for the exchange of rings and dinner to follow.", "अंगूठी की रस्म और रात्रिभोज में सादर आमंत्रित हैं।"], date: "2027-02-06",
      },
    }),
  entry("forever-begins", "Forever Begins", "Engagement & Roka", "arch", "#e8e9df", "#24352c", "#3f5b4b",
    "A sage editorial engagement layout with an optional portrait and spacious photo-free composition.", {
      layers: [intro(left(88, 811), 87, 23, 2), title(left(88, 811), 145, 145, 91, "italic"),
        layer("name1Join", "First name", forever, 343, 96, 66), layer("name2", "Second name", forever, 441, 105, 74),
        date(forever, 598, 29), time(forever, 666), venue(forever, 728, 29),
        ...closing(left(90, 760), 1000)],
      rules: [{ x: 89, y: 299, length: 821 }, { x: 89, y: 570, length: 246 }, { x: 89, y: 934, length: 821 }],
      noPhotoLayers: [intro(foreverWide, 154), title(foreverWide, 220, 127, 86, "italic"),
        layer("name1", "First name", foreverWide, 375, 153, 123),
        layer("separator", "Separator", foreverWide, 535, 63, 43, "italic", true),
        layer("name2", "Second name", foreverWide, 599, 158, 123),
        date(centre(352, 111), 822), time(centre(372, 531), 828), venue(foreverWide, 908), ...closing(foreverWide, 1006)],
      noPhotoRules: [{ x: 111, y: 357, length: 778 }, { x: 111, y: 791, length: 778 },
        { x: 501, y: 826, length: 55, vertical: true }, { x: 111, y: 1200, length: 778 }],
      photo: { id: "primary", label: "Couple photo", x: 402, y: 325, width: 508, height: 575, radius: 0, demo: artworkRoot + "forever-begins-demo.webp" },
      sample: {
        title: ["We’re Engaged", "हमारी सगाई"], intro: ["AN ENGAGEMENT CELEBRATION", "सगाई का उत्सव"],
        venue: ["The Olive House, Pune", "ऑलिव हाउस, पुणे"], time: ["4:30 pm onwards", "शाम ४:३० बजे से"],
        message: ["An afternoon with the people who’ve seen us grow together.", "उन अपनों के साथ एक शाम जिन्होंने हमारा सफ़र देखा है।"], date: "2027-02-07",
      },
    }, false),
  entry("our-little-story", "Our Little Story", "Save the Date", "botanical", "#e7eef1", "#183f4e", "#315b64",
    "An illustrated Indian street, teal scooter and bougainvillea beneath a bold date block.", {
      layers: [intro(story, 124, 22, 2), title(story, 187, 92, 62, "italic"),
        layer("day", "Date", left(227, 220), 284, 207, 178),
        layer("monthYear", "Date", left(527, 364), 343, 105, 40, "mono", true, 1),
        names(story, 522, 107, 82), venue(story, 646, 32), ...closing(story, 740)],
      rules: [{ x: 475, y: 311, length: 149, vertical: true }, { x: 234, y: 503, length: 642 }], photo: round(745, 994),
      sample: {
        title: ["Save the Date", "शुभ दिन याद रखें"], intro: ["OUR LITTLE STORY CONTINUES", "हमारी कहानी का नया अध्याय"],
        venue: ["Jaipur, Rajasthan", "जयपुर, राजस्थान"],
        message: ["Keep the day free for us. Invitation to follow.", "यह दिन हमारे लिए रखें। निमंत्रण जल्द आएगा।"], date: "2027-10-09",
      },
    }),
  entry("mark-your-calendar", "Mark Your Calendar", "Save the Date", "arch", "#f6f1e6", "#252a37", "#91394b",
    "Minimal calendar typography with a replaceable garden photograph and a fully typographic alternative.", {
      layers: [title(calendar, 88, 105, 57, "sans"), layer("numericDate", "Date", calendar, 209, 152, 121, "mono", true, -1),
        names(calendar, 405, 110, 82), venue(calendar, 530, 34), ...closing(calendar, 1110, 28)],
      rules: [{ x: 103, y: 194, length: 794 }, { x: 103, y: 378, length: 794 }, { x: 103, y: 1085, length: 794 }],
      noPhotoLayers: [title(calendar, 146, 106, 68, "sans"), layer("numericDate", "Date", calendar, 301, 187, 129, "mono", true, -1),
        names(calendar, 586, 160, 111), venue(calendar, 815, 43), ...closing(calendar, 936, 29)],
      noPhotoRules: [{ x: 103, y: 262, length: 794 }, { x: 103, y: 519, length: 794 },
        { x: 103, y: 781, length: 794 }, { x: 103, y: 1207, length: 794 }],
      photo: { id: "primary", label: "Couple photo", x: 103, y: 637, width: 794, height: 415, radius: 0, demo: artworkRoot + "mark-your-calendar-demo.webp" },
      sample: {
        title: ["MARK YOUR CALENDAR", "तारीख़ याद रखें"], intro: ["", ""],
        venue: ["Kochi, Kerala", "कोच्चि, केरल"],
        message: ["We’re getting married. Formal invitation to follow.", "हम विवाह कर रहे हैं। औपचारिक निमंत्रण जल्द आएगा।"], date: "2027-11-28",
      },
    }, false),
  entry("grand-welcome", "Grand Welcome", "Welcome Board", "palace", "#eee0c1", "#4b291f", "#7b3b2b",
    "A tall carved sandstone gateway and floral details frame extra-large lettering for a venue entrance.", {
      layers: [intro(welcome, 317, 22, 2), title(welcome, 382, 93, 56, "italic"),
        layer("name1", "First name", welcome, 488, 154, 126),
        layer("separator", "Separator", welcome, 645, 69, 49, "italic", true),
        layer("name2", "Second name", welcome, 723, 157, 126),
        date(welcome, 939, 43), venue(welcome, 1014, 37), ...closing(welcome, 1104, 28)],
      rules: [{ x: 425, y: 924, length: 150 }], photo: round(414, 174),
      sample: {
        title: ["Welcome to our wedding", "हमारे विवाह में आपका स्वागत है"], intro: ["THE WEDDING OF", "शुभ विवाह"],
        venue: ["Chand Bagh Palace", "चाँद बाग पैलेस"],
        message: ["We’re so glad you’re here.", "आपका हार्दिक स्वागत है।"], date: "2027-10-09",
      },
    }),
  entry("garden-of-love", "Garden of Love", "Welcome Board", "botanical", "#f0eaf2", "#323046", "#57526b",
    "Pastel botanical studies on lilac paper with prominent couple names and an airy centre.", {
      layers: [intro(garden, 196, 22, 1), title(garden, 265, 92, 59, "italic"), names(garden, 369, 185, 114),
        date(garden, 651, 41), venue(garden, 733, 37), ...closing(garden, 849, 30)],
      rules: [{ x: 441, y: 613, length: 144 }], photo: round(670, 922),
      sample: {
        title: ["Welcome to our wedding", "हमारे विवाह में आपका स्वागत है"], intro: ["A DAY IN THE GARDEN", "बाग़ में एक ख़ास दिन"],
        venue: ["The Glass Palm, Kochi", "द ग्लास पाम, कोच्चि"],
        message: ["Take a moment to smell the flowers.", "इन फूलों के बीच आपका स्वागत है।"], date: "2027-11-28",
      },
    }),
  entry("the-wedding-weekend", "The Wedding Weekend", "Wedding Itinerary", "palace", "#f5efdf", "#243f5d", "#3a5972",
    "An indigo lakeside folio with an editable programme for up to five wedding events.", {
      layers: [intro(itinerary, 100, 22, 2), title(itinerary, 151, 110, 54, "italic"), names(itinerary, 273, 100, 62),
        layer("message", "Invitation message", left(289, 618), 1097, 65, 25, "italic"),
        layer("tagline", "Extra note / tagline", left(289, 618), 1164, 52, 19, "sans", true)],
      rules: [{ x: 91, y: 392, length: 818 }], photo: round(734, 190),
      itinerary: true,
      sample: {
        title: ["The Wedding Weekend", "विवाह की रूपरेखा"], intro: ["UDAIPUR · WEDDING GUIDE", "उदयपुर · विवाह कार्यक्रम"],
        venue: ["", ""], message: ["We can’t wait to celebrate with you by the lake.", "झील के किनारे आपके साथ उत्सव मनाने का इंतज़ार है।"], date: "2027-10-09",
      },
    }),
];

