export interface WeddingItineraryEvent {
  id: number;
  name: string;
  date: string;
  time: string;
  venue: string;
}

export const MAX_ITINERARY_EVENTS = 5;
export const ITINERARY_LIMITS = { name: 65, time: 46, venue: 140 } as const;

const samples = [
  { date: "2027-10-08", en: ["Welcome Dinner", "7:00 pm", "The Lakeside Terrace, Chand Bagh Palace"], hi: ["स्वागत रात्रिभोज", "शाम ७ बजे", "लेकसाइड टेरेस, चाँद बाग पैलेस"] },
  { date: "2027-10-09", en: ["Haldi", "10:30 am", "Marigold Courtyard, Chand Bagh Palace"], hi: ["हल्दी समारोह", "सुबह १०:३० बजे", "गेंदा आँगन, चाँद बाग पैलेस"] },
  { date: "2027-10-09", en: ["Wedding Ceremony", "4:00 pm", "The Lake Pavilion, Chand Bagh Palace"], hi: ["शुभ विवाह", "शाम ४ बजे", "झील मंडप, चाँद बाग पैलेस"] },
  { date: "2027-10-10", en: ["Farewell Brunch", "11:00 am", "The Garden Room, Chand Bagh Palace"], hi: ["विदाई भोज", "सुबह ११ बजे", "गार्डन रूम, चाँद बाग पैलेस"] },
];

export function itinerarySamples(language: "en" | "hi"): WeddingItineraryEvent[] {
  return samples.map((sample, index) => {
    const [name, time, venue] = sample[language];
    return { id: index + 1, date: sample.date, name, time, venue };
  });
}

export function addItineraryEvent(events: WeddingItineraryEvent[]): WeddingItineraryEvent[] {
  if (events.length >= MAX_ITINERARY_EVENTS) return events;
  const last = events.at(-1);
  const id = Math.max(0, ...events.map(event => event.id)) + 1;
  return [...events, { id, name: "", date: last?.date ?? "", time: "", venue: "" }];
}

export function moveItineraryEvent(events: WeddingItineraryEvent[], index: number, direction: -1 | 1): WeddingItineraryEvent[] {
  const target = index + direction;
  if (!events[index] || !events[target]) return events;
  const ordered = [...events];
  [ordered[index], ordered[target]] = [ordered[target], ordered[index]];
  return ordered;
}

