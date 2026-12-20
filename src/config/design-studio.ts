export const STUDIO_HUB = {
  path: "/design-studio",
  title: "Free Design Studio for Cards & Invitations | Shotexa",
  description: "Make Christmas cards, New Year greetings and wedding invitations in Shotexa Design Studio. Personalize a template and download it for free.",
  h1: "Shotexa Design Studio",
  socialAlt: "A selection of Shotexa’s original holiday stationery on deep green paper.",
  faqs: [
    { q: "What can I make in Shotexa Design Studio?", a: "Choose from Christmas cards, New Year greetings and party invitations, and Wedding Studio invitations and welcome posters." },
    { q: "Is Shotexa Design Studio free?", a: "Yes. You can edit and download your design without a signup or watermark." },
    { q: "Where are my photos processed?", a: "Your browser opens, crops and renders the photos you choose. Your files stay on your device and drafts clear when you reload or leave the editor." },
  ],
  examples: [
    { label: "Holiday greeting", text: "May the days ahead bring quiet moments and good company." },
    { label: "Invitation opening", text: "We’d love to celebrate this moment with you." },
  ],
} as const;

export const STUDIO_COLLECTIONS = [
  {
    id: "christmas",
    path: "/christmas-card-maker",
    name: "Christmas",
    h1: "Christmas card maker",
    title: "Free Christmas Card Maker & Photo Cards | Shotexa",
    description: "Make a free Christmas card with your own greeting, family photo or Hindi message. Choose an original design and download it as PNG, JPG or PDF.",
    socialAlt: "Emerald botanical, blue watercolor and burgundy family Christmas card designs.",
    lead: "A handwritten-feeling greeting, a snowy scene or a card with your own family photo. Choose a design and make it yours.",
    deck: "Watercolor snow, gold ornaments and room for your favorite family photograph.",
    heroIds: ["winter-wonderland", "emerald-christmas", "christmas-memories"],
    faqs: [
      { q: "How do I make a Christmas card with a family photo?", a: "Open Christmas Memories, choose a PNG, JPG or WebP from your device, then use zoom and position to frame it. You can also use the layout with your wording alone." },
      { q: "Can I write my Christmas greeting in Hindi?", a: "Yes. Choose Hindi sample wording or type your own in any text field. English and Hindi can appear on the same card." },
      { q: "Which format works for sharing or printing a Christmas card?", a: "Use JPG or PNG for messages and social posts. For printing, choose the 5 × 7-inch size or a paper size and download the PDF." },
    ],
    examples: [
      { label: "Family Christmas card", text: "Here’s to more slow mornings and little moments together." },
      { label: "Classic Christmas wish", text: "May your home be filled with candlelight, laughter and the people you love." },
      { label: "हिन्दी शुभकामना", text: "आपका घर खुशियों, हँसी और अपनों के प्यार से भरा रहे।", lang: "hi" },
    ],
  },
  {
    id: "new-year",
    path: "/new-year-card-maker",
    name: "New Year",
    h1: "New Year card and invitation maker",
    title: "Free New Year Card & Party Invitation Maker | Shotexa",
    description: "Create a New Year greeting, editable-year party invitation or company card with your logo. Personalize it online and download free as PNG, JPG or PDF.",
    socialAlt: "Black and gold Midnight, champagne Golden Celebration and electric lime New Year party cards.",
    lead: "Send a wish, host a countdown or thank the people you work with. Personalize the year, the wording and the details.",
    deck: "Midnight gold, champagne type, club posters and polished business greetings.",
    heroIds: ["golden-celebration", "midnight-2027", "new-years-eve-party"],
    faqs: [
      { q: "Can I reuse these New Year designs next year?", a: "Yes. Every New Year design has an editable year. The party invitation also has a separate calendar date and time, so both can be updated for your next event." },
      { q: "Can I add our company's logo to a greeting?", a: "Open Corporate New Year to add a PNG, JPG or WebP logo and edit your company name and details. A transparent PNG keeps its original background." },
      { q: "Can I share an invitation on WhatsApp or Instagram?", a: "Yes. Pick square, 4:5 portrait or 9:16 story and save a PNG or JPG to share. You can also choose a print size and download a PDF." },
    ],
    examples: [
      { label: "Personal New Year greeting", text: "Here’s to bright beginnings and good things to come." },
      { label: "Business greeting", text: "Thank you for your trust and partnership. We wish you a rewarding year ahead." },
      { label: "हिन्दी शुभकामना", text: "नए साल में आपकी हर सुबह नई उम्मीद लेकर आए।", lang: "hi" },
    ],
  },
] as const;

export type SeasonalCollection = typeof STUDIO_COLLECTIONS[number];
export const STUDIO_PAGES = [STUDIO_HUB, ...STUDIO_COLLECTIONS] as const;
