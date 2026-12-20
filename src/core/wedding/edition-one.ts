import type { WeddingTemplate } from "./catalog";
import { centre, editionTemplate, layer, left, round, type Placement, type WeddingEdition } from "./edition-layout";
import type { PhotoSlot } from "./modern";
import type { WeddingTextLayer } from "./premium";

type Ceremony = "Wedding" | "Haldi" | "Mehndi";

const intro = (place: Placement, y: number) => layer("intro", "Intro / family names", place, y, 50, 19, "sans", true, 1);
const title = (place: Placement, y: number, size = 39, style: WeddingTextLayer["style"] = "italic", height = 65) =>
  layer("heading", "Event title", place, y, height, size, style, true);
const names = (place: Placement, y: number, size = 83, style?: WeddingTextLayer["style"], height = 108) =>
  layer("couple", "Names", place, y, height, size, style);
const details = (place: Placement, y: number) => [
  layer("date", "Date", place, y, 45, 32),
  layer("time", "Time", place, y + 49, 41, 23, "sans", true),
  layer("venue", "Venue", place, y + 91, 67, 29),
];
const closing = (place: Placement, y: number) => [
  layer("message", "Invitation message", place, y, 82, 24, "italic"),
  layer("tagline", "Extra note / tagline", place, y + 86, 52, 20, "sans", true),
];
const realPhoto = (id: string, label: string, x: number, y: number, width: number, height: number, radius = 0): PhotoSlot =>
  ({ id: "primary", label, x, y, width, height, radius, demo: "/wedding/collection-one/" + id + "-demo.webp" });

const royal = centre(620);
const editorial = centre(805);
const pichwai = centre(644);
const sacred = centre(660);
const coastal = left(104, 664);
const forever = left(100, 705);
const marigold = left(294, 612);
const citrus = left(164, 612);
const hues = centre(740);
const golden = centre(758);
const emerald = centre(625);
const carnival = centre(778);
const henna = left(90, 764);
const tropical = left(109, 654);

function entry(id: string, name: string, occasion: Ceremony, motif: WeddingTemplate["motif"],
  paper: string, ink: string, accent: string, description: string, edition: WeddingEdition, illustrated = true) {
  return editionTemplate(id, name, occasion, motif, paper, ink, accent, description, edition,
    illustrated ? { src: "/wedding/collection-one/" + id + ".webp", width: 1060, height: 1484 } : undefined);
}

export const WEDDING_EDITION_ONE = [
  entry("royal-palace", "Royal Palace", "Wedding", "palace", "#d9e3f0", "#1e3454", "#344e70",
    "Blue-hour watercolor with carved Rajasthani jharokhas and a palace terrace.", {
      layers: [intro(royal, 118), title(royal, 177), names(royal, 241, 86), ...details(royal, 397), ...closing(centre(564), 557)],
      rules: [{ x: 445, y: 376, length: 110 }], photo: round(412, 984),
      sample: { title: ["The Wedding of", "शुभ विवाह"], venue: ["Chand Bagh Palace, Udaipur", "चाँद बाग पैलेस, उदयपुर"],
        message: ["Join us for dinner and dancing after the ceremony.", "विवाह के बाद रात्रिभोज और नृत्य में हमारे साथ शामिल हों।"] },
    }),
  entry("editorial-romance", "Editorial Romance", "Wedding", "arch", "#f4e8d9", "#43251c", "#863c33",
    "A fashion-editorial wedding card with a warm, replaceable photograph and fine red rules.", {
      layers: [title(editorial, 62, 27, "sans"), names(editorial, 130, 107), intro(editorial, 236),
        ...details(left(116, 765), 972), ...closing(left(116, 758), 1136)],
      rules: [{ x: 116, y: 292, length: 768 }, { x: 116, y: 951, length: 768 }],
      noPhotoLayers: [title(editorial, 150, 28, "sans"), intro(editorial, 253),
        layer("name1", "First name", editorial, 347, 145, 112, "italic"),
        layer("separator", "Separator", editorial, 505, 58, 47, "italic", true),
        layer("name2", "Second name", editorial, 573, 145, 112, "italic"),
        ...details(editorial, 809), ...closing(editorial, 1019)],
      noPhotoRules: [{ x: 125, y: 120, length: 750 }, { x: 442, y: 778, length: 116 }, { x: 125, y: 1240, length: 750 }],
      photo: realPhoto("editorial-romance", "Couple photo", 116, 310, 768, 618),
      sample: { title: ["WE’RE GETTING MARRIED", "हम विवाह कर रहे हैं"], venue: ["Aangan House, Jaipur", "आँगन हाउस, जयपुर"],
        message: ["Dinner, dancing and a lifetime to follow.", "आइए, हमारे साथ जश्न मनाएँ।"] },
    }, false),
  entry("pichwai-heritage", "Pichwai Heritage", "Wedding", "lotus", "#32122e", "#fff0d9", "#f6c8af",
    "Pichwai-inspired peacocks and a painted lotus pond on deep aubergine.", {
      layers: [title(pichwai, 131, 42), intro(pichwai, 200), names(pichwai, 270, 91, "italic"),
        ...details(pichwai, 436), ...closing(pichwai, 610)],
      rules: [{ x: 456, y: 411, length: 88 }], photo: round(415, 920),
      sample: { title: ["A Sacred Union", "मंगल परिणय"], venue: ["Kamal Mahal, Nathdwara", "कमल महल, नाथद्वारा"],
        message: ["We would be delighted to receive\nyour blessings on our wedding day.", "आपकी उपस्थिति और आशीर्वाद\nहमारे लिए अनमोल हैं।"] },
    }),
  entry("sacred-vows", "Sacred Vows", "Wedding", "palace", "#f5e5c3", "#54291c", "#803c26",
    "Jasmine garlands and a finely painted South Indian gopuram at dawn.", {
      layers: [intro(sacred, 240), title(sacred, 294, 42), names(sacred, 353, 93, undefined, 126),
        ...details(sacred, 539), ...closing(sacred, 704)],
      rules: [{ x: 432, y: 515, length: 136 }], photo: round(701, 1016),
      sample: { title: ["Wedding Ceremony", "विवाह समारोह"], venue: ["Malligai Mandapam, Chennai", "मल्लिगै मंडपम, चेन्नई"],
        message: ["Kindly join us and bless our new beginning.", "पधारकर हमारे नए जीवन को आशीर्वाद दें।"],
        time: ["7:30 am onwards", "सुबह ७:३० बजे से"] },
    }),
  entry("coastal-wedding", "Coastal Wedding", "Wedding", "botanical", "#f8f4e8", "#254f4b", "#32665d",
    "Sea-glass surf and a sweeping coconut palm in a Konkan coast watercolor.", {
      layers: [intro(coastal, 100), names(coastal, 160, 87, "italic"), title(coastal, 274, 36), ...details(coastal, 381), ...closing(left(104, 575), 553)],
      rules: [{ x: 104, y: 361, length: 98 }], photo: round(116, 961),
      sample: { title: ["A Wedding by the Sea", "समंदर किनारे शुभ विवाह"], venue: ["Casa da Praia, South Goa", "कासा दा प्राया, दक्षिण गोवा"],
        message: ["Meet us where the sand meets the sea.", "समंदर किनारे हमारे साथ खुशियाँ बाँटें।"],
        time: ["4:30 pm onwards", "शाम ४:३० बजे से"] },
    }),
  entry("forever-together", "Forever Together", "Wedding", "botanical", "#f7ddcf", "#582e37", "#7b3d4a",
    "A painted bride and groom share a quiet moment among garden roses and sandstone.", {
      layers: [intro(forever, 123), title(forever, 192, 35, "italic"), names(forever, 263, 90, "italic"),
        ...details(left(100, 658), 427), ...closing(left(100, 599), 604)],
      rules: [{ x: 100, y: 407, length: 105 }], photo: round(122, 960),
      sample: { title: ["Our Wedding Invitation", "हमारे विवाह का निमंत्रण"], venue: ["Gulab House, Lucknow", "गुलाब हाउस, लखनऊ"],
        message: ["Please join us for our wedding ceremony.", "हमारे विवाह समारोह में सादर पधारें।"] },
    }),
  entry("marigold-courtyard", "Marigold Courtyard", "Haldi", "marigold", "#f8bd68", "#522b13", "#743b15",
    "Marigold urns, turmeric textiles and a sunlit haveli stairway in layered gouache.", {
      layers: [intro(marigold, 122), title(marigold, 185, 72, undefined, 112), names(marigold, 310, 58),
        ...details(marigold, 457), ...closing(marigold, 632)],
      rules: [{ x: 294, y: 425, length: 124 }], photo: round(742, 1078),
      sample: { title: ["Haldi", "हल्दी समारोह"], venue: ["Aam Bagh Courtyard, Jodhpur", "आम बाग चौक, जोधपुर"],
        message: ["Come in yellow and stay for the laughter.", "पीले रंग में आइए और खुशियाँ बाँटिए।"],
        time: ["10:30 am onwards", "सुबह १०:३० बजे से"] },
    }),
  entry("citrus-sunshine", "Citrus Sunshine", "Haldi", "botanical", "#fbefc7", "#153f7e", "#214c89",
    "Hand-painted lemons and painterly cobalt tiles frame a Mediterranean Haldi card.", {
      layers: [intro(citrus, 203), title(citrus, 263, 69, "italic", 104), names(citrus, 385, 63),
        ...details(citrus, 528), ...closing(citrus, 711)],
      rules: [{ x: 164, y: 511, length: 122 }], photo: round(574, 923),
      sample: { title: ["A Sunny Haldi", "हल्दी की धूप"], venue: ["The Lemon Grove, Pune", "लेमन ग्रोव, पुणे"],
        message: ["A little turmeric, a lot of sunshine.", "हल्दी, धूप और ढेर सारी खुशियाँ।"],
        time: ["11:00 am onwards", "सुबह ११ बजे से"] },
    }),
  entry("haldi-hues", "Haldi Hues", "Haldi", "marigold", "#f9a4ac", "#5c1934", "#77253b",
    "A jubilant Haldi gathering painted in hibiscus pink, saffron and coral.", {
      layers: [intro(hues, 96), title(hues, 150, 88, undefined, 119), names(hues, 265, 67, "italic"),
        ...details(hues, 424), ...closing(hues, 588)],
      rules: [{ x: 423, y: 404, length: 154 }], photo: round(740, 1039),
      sample: { title: ["Haldi Hues", "हल्दी के रंग"], venue: ["Amaltas Lawn, Delhi", "अमलतास लॉन, दिल्ली"],
        message: ["Join us for petals, golden hues and happy tears.", "फूलों और हल्दी से सजी खुशियों में शामिल हों।"],
        time: ["11:30 am onwards", "सुबह ११:३० बजे से"] },
    }),
  entry("golden-memories", "Golden Memories", "Haldi", "marigold", "#faeac5", "#573319", "#794824",
    "A candid Haldi portrait framed in warm ivory with painted marigolds and jasmine.", {
      layers: [intro(golden, 89), title(golden, 143, 57, "italic", 87), names(golden, 233, 65),
        ...details(golden, 934), ...closing(golden, 1093)],
      rules: [{ x: 427, y: 902, length: 146 }],
      noPhotoLayers: [intro(golden, 203), title(golden, 269, 71, "italic", 110),
        names(golden, 416, 87, undefined, 124), ...details(golden, 657), ...closing(golden, 855)],
      noPhotoRules: [{ x: 420, y: 606, length: 160 }],
      photo: realPhoto("golden-memories", "Haldi photo", 141, 364, 718, 513, 16),
      sample: { title: ["The Haldi Ceremony", "हल्दी समारोह"], venue: ["Kesar House, Ahmedabad", "केसर हाउस, अहमदाबाद"],
        message: ["We’d love for you to share this golden morning.", "इस सुनहरी सुबह में हमारे साथ शामिल हों।"],
        time: ["10:00 am onwards", "सुबह १० बजे से"] },
    }),
  entry("emerald-garden", "Emerald Garden", "Mehndi", "botanical", "#0b332c", "#fff2d6", "#ebd1a1",
    "A moonlit emerald conservatory with a bronze arch, ferns and pale tuberose.", {
      layers: [intro(emerald, 230), title(emerald, 286, 65, "italic", 101), names(emerald, 407, 75),
        ...details(emerald, 568), ...closing(emerald, 746)],
      rules: [{ x: 444, y: 542, length: 112 }], photo: round(413, 1024),
      sample: { title: ["Mehndi Under the Stars", "सितारों तले मेहंदी"], venue: ["Raat Rani Garden, Jaipur", "रात रानी बाग, जयपुर"],
        message: ["An evening of henna, music and good company.", "मेहंदी, संगीत और अपनों के साथ एक शाम।"] },
    }),
  entry("mehndi-carnival", "Mehndi Carnival", "Mehndi", "paisley", "#842145", "#fff4d8", "#ffe0a3",
    "Mirrorwork, coral ribbons and colourful thread tassels on deep rose textile.", {
      layers: [intro(carnival, 455), layer("heading", "Event title", carnival, 503, 112, 87, "display", true, 2), names(carnival, 626, 70, "italic"),
        ...details(carnival, 772), ...closing(carnival, 930)],
      rules: [{ x: 422, y: 749, length: 156 }], photo: round(742, 1082),
      sample: { title: ["MEHNDI CARNIVAL", "मेहंदी का उत्सव"], venue: ["Rang Pavilion, Mumbai", "रंग पवेलियन, मुंबई"],
        message: ["Wear something bright and come ready to dance.", "रंगीन पहनावा पहनें और नाचने के लिए तैयार आएँ।"] },
    }),
  entry("henna-tales", "Henna Tales", "Mehndi", "paisley", "#f3d4b9", "#50271c", "#794137",
    "An ink study of hands adorned with finely drawn bridal henna.", {
      layers: [intro(henna, 160), title(henna, 216, 76, "italic", 106), names(henna, 334, 80),
        ...details(left(90, 555), 504), ...closing(left(90, 447), 712)],
      rules: [{ x: 90, y: 481, length: 115 }], photo: round(100, 936),
      sample: { title: ["An Evening of Henna", "मेहंदी की शाम"], venue: ["Chinar House, Srinagar", "चिनार हाउस, श्रीनगर"],
        message: ["Join us for intricate henna and old stories.", "मेहंदी और पुरानी कहानियों की शाम में आइए।"] },
    }),
  entry("tropical-mehndi", "Tropical Mehndi", "Mehndi", "botanical", "#f8d3df", "#143e32", "#773652",
    "Oversized philodendron leaves and scarlet anthuriums on soft pink paper.", {
      layers: [intro(left(109, 510), 433), title(left(109, 592), 488, 65, "italic", 108), names(tropical, 601, 75),
        ...details(tropical, 755), ...closing(left(109, 550), 921)],
      rules: [{ x: 109, y: 724, length: 128 }], photo: round(637, 945),
      sample: { title: ["Mehndi in Bloom", "फूलों संग मेहंदी"], venue: ["The Glass Palm, Kochi", "द ग्लास पाम, कोच्चि"],
        message: ["Wear your favourite colour and stay to dance.", "अपने पसंदीदा रंग में आइए और संगीत का आनंद लें।"],
        time: ["4:00 pm onwards", "शाम ४ बजे से"] },
    }),
];
