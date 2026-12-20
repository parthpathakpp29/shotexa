import type { Occasion, WeddingDraft, WeddingTemplate } from "./catalog";
import type { PhotoSlot } from "./modern";
import type { LayerField, WeddingTextLayer } from "./premium";

type Bilingual = [english: string, hindi: string];
export type Placement = { x: number; width: number; align: "left" | "center" };
type Rule = { x: number; y: number; length: number; vertical?: boolean };
export interface WeddingEdition {
  layers: WeddingTextLayer[];
  photo: PhotoSlot;
  rules: Rule[];
  noPhotoLayers?: WeddingTextLayer[];
  noPhotoRules?: Rule[];
  itinerary?: true;
  sample: { title: Bilingual; venue: Bilingual; message: Bilingual; time?: Bilingual; intro?: Bilingual; date?: string };
}

export const centre = (width: number, x = (1000 - width) / 2): Placement => ({ x, width, align: "center" });
export const left = (x: number, width: number): Placement => ({ x, width, align: "left" });
export const layer = (field: LayerField, label: string, place: Placement, y: number, height: number, max: number,
  style?: WeddingTextLayer["style"], accent = false, tracking = 0): WeddingTextLayer =>
  ({ ...place, field, label, y, height, max, min: 17, style, accent, tracking, lineHeight: 1.2 });

export const round = (x: number, y: number): PhotoSlot =>
  ({ id: "portrait", label: "Optional portrait", x, y, width: 172, height: 172, radius: 86 });

export function editionTemplate(
  id: string, name: string, occasion: Occasion, motif: WeddingTemplate["motif"],
  paper: string, ink: string, accent: string, description: string, edition: WeddingEdition,
  artwork?: WeddingTemplate["artwork"],
): WeddingTemplate & { edition: WeddingEdition } {
  return { id, name, occasion, motif, paper, ink, accent, flower: accent, description, premium: true, edition, artwork };
}

export function editionWording(edition: WeddingEdition | undefined, language: WeddingDraft["language"]): Partial<WeddingDraft> | undefined {
  const sample = edition?.sample;
  if (!sample) return;
  const index = language === "hi" ? 1 : 0;
  return {
    intro: sample.intro?.[index] ?? (index ? "परिवार के साथ" : "TOGETHER WITH OUR FAMILIES"),
    heading: sample.title[index], venue: sample.venue[index], message: sample.message[index],
    ...(sample.time && { time: sample.time[index] }),
    ...(sample.date && { date: sample.date }),
  };
}

