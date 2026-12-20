import { describe, expect, it, vi, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import { OCCASIONS, PRINT_SIZES, WEDDING_TEMPLATES, formattedDate, selectWeddingTemplate, starterDraft } from "@/core/wedding/catalog";
import { fitText, wrapText } from "@/core/wedding/text";
import { WEDDING_EDITION_ONE } from "@/core/wedding/edition-one";
import { WEDDING_EDITION_TWO } from "@/core/wedding/edition-two";
import { WEDDING_EDITION_THREE } from "@/core/wedding/edition-three";
import { MAX_ITINERARY_EVENTS, addItineraryEvent, moveItineraryEvent } from "@/core/wedding/itinerary";
import { CHRISTMAS_TEMPLATES, NEW_YEAR_TEMPLATES } from "@/core/design-studio/templates";
import { weddingPreviewLink } from "@/core/wedding/discovery";
import { WEDDING_PAGES } from "@/config/wedding";
import { acceptsScreenshotInput, sitemapPaths, staticMetadata } from "@/config/routes";
const measure = (text: string,size: number) => Array.from(new Intl.Segmenter("hi",{granularity:"grapheme"}).segment(text)).length * size * .55;
afterEach(() => vi.unstubAllEnvs());
describe("Wedding Studio text safety",() => {
 it("wraps explicit paragraphs and long words without losing text",() => {
   const lines=wrapText("An invitation\nExtraordinarilylongname",80,20,measure);
   expect(lines.join("").replaceAll(" ","")).toBe("AninvitationExtraordinarilylongname");
   expect(lines.every(line => measure(line,20)<=80)).toBe(true);
 });
 it("keeps Hindi conjuncts and combining marks together",() => {
   const input="श्रद्धा प्रज्ञा क्षितिज";
   const lines=wrapText(input,35,25,measure);
   const graphemes=(s:string)=>Array.from(new Intl.Segmenter("hi",{granularity:"grapheme"}).segment(s),part=>part.segment);
   expect(lines.flatMap(graphemes).filter(x=>x!==" ")).toEqual(graphemes(input).filter(x=>x!==" "));
 });
 it("shrinks text to fit both dimensions and reports impossible content",() => {
   const result=fitText("Aarya and Vivaan celebrate together",180,100,70,16,measure);
   expect(result.fits).toBe(true); expect(result.size).toBeLessThan(70);
   expect(result.lines.length*result.lineHeight).toBeLessThanOrEqual(100);
   expect(result.lines.every(line=>measure(line,result.size)<=180)).toBe(true);
   expect(fitText("Too much wording ".repeat(50),100,30,40,18,measure).fits).toBe(false);
 });
 it("does not silently split an oversized single grapheme",() => {
   expect(fitText("क्ष",1,100,40,18,measure).fits).toBe(false);
 });
 it("formats dates without timezone drift and rejects impossible dates",() => {
   expect(formattedDate("2027-02-14","en")).toBe("14 February 2027");
   expect(formattedDate("2027-02-14","hi")).toContain("फ़रवरी");
   expect(formattedDate("2027-02-30","en")).toBe("");
   expect(formattedDate("not-a-date","hi")).toBe("");
   expect(formattedDate("","en")).toBe("");
 });
});
describe("Wedding Studio release contracts",() => {
 it("ships 60 unique templates across all requested occasions",() => {
   expect(WEDDING_TEMPLATES).toHaveLength(60);
   expect(WEDDING_EDITION_ONE.reduce<Record<string, number>>((counts, template) => {
     counts[template.occasion] = (counts[template.occasion] ?? 0) + 1;
     return counts;
   }, {})).toEqual({ Wedding: 6, Haldi: 4, Mehndi: 4 });
   expect(WEDDING_EDITION_TWO.map(template => template.occasion)).toEqual([
     "Sangeet", "Sangeet", "Sangeet",
     "DJ Night & Cocktail", "DJ Night & Cocktail", "DJ Night & Cocktail",
     "Reception", "Reception", "Reception", "Reception",
   ]);
   expect(WEDDING_EDITION_THREE.map(template => template.occasion)).toEqual([
     "Engagement & Roka", "Engagement & Roka", "Engagement & Roka", "Save the Date", "Save the Date",
     "Welcome Board", "Welcome Board", "Wedding Itinerary",
   ]);
   expect(new Set([...WEDDING_TEMPLATES, ...CHRISTMAS_TEMPLATES, ...NEW_YEAR_TEMPLATES].map(template => template.id)).size).toBe(72);
   expect(new Set(WEDDING_TEMPLATES.map(t=>t.id)).size).toBe(60);
   expect(new Set(WEDDING_TEMPLATES.map(t=>t.occasion))).toEqual(new Set(OCCASIONS));
   for(const t of WEDDING_TEMPLATES) {
     const edition = t.edition;
     if (edition) {
       const preview = readFileSync("public" + weddingPreviewLink(t.id));
       expect(preview.toString("ascii", 8, 12)).toBe("WEBP");
       if (t.artwork) expect(readFileSync("public" + t.artwork.src).toString("ascii", 8, 12)).toBe("WEBP");
       if (edition.photo.demo) expect(readFileSync("public" + edition.photo.demo).toString("ascii", 8, 12)).toBe("WEBP");
       continue;
     }
     const preview=readFileSync("public/wedding/templates/"+t.id+".svg","utf8");
     expect(preview).toContain("<svg"); expect(preview).not.toMatch(/<script|https?:\/\/(?!www.w3.org)/);
     expect(preview).toContain("Aarya"); if(!t.artwork)expect(preview).toContain(t.paper);else expect(preview).toContain("data:image/webp;base64,");
   }
 });
 it("preselects each route, registers unique canonical metadata and preserves screenshot intake boundaries",() => {
   vi.stubEnv("VERCEL_ENV","production"); vi.stubEnv("SHOTEXA_NOINDEX","");
   expect(new Set(WEDDING_PAGES.map(p=>p.title)).size).toBe(10);
   expect(new Set(WEDDING_PAGES.map(p=>p.description)).size).toBe(10);
   for(const page of WEDDING_PAGES) {
     expect(sitemapPaths().filter(p=>p===page.path)).toHaveLength(1);
     expect(staticMetadata(page.path).alternates?.canonical).toBe(page.path);
     expect(staticMetadata(page.path).robots).toMatchObject({index:true});
     expect(starterDraft(page.occasion).occasion).toBe(page.occasion);
     expect(acceptsScreenshotInput(page.path)).toBe(false);
   }
   expect(acceptsScreenshotInput("/screenshot-editor")).toBe(true);
 });
 it("adds and reorders itinerary events while retaining them on template changes", () => {
   const draft=starterDraft("Wedding Itinerary", "hi");
   const events=addItineraryEvent(draft.itinerary!);
   expect(events).toHaveLength(MAX_ITINERARY_EVENTS);
   expect(addItineraryEvent(events)).toBe(events);
   expect(moveItineraryEvent(events, 0, -1)).toBe(events);
   const ordered=moveItineraryEvent(events, 1, -1);
   expect(ordered[0]).toEqual(events[1]);
   expect(ordered[0].name).toBe("हल्दी समारोह");
   const invitation=selectWeddingTemplate({ ...draft, itinerary: ordered }, "gulabi-palace");
   expect(selectWeddingTemplate(invitation, "the-wedding-weekend").itinerary).toEqual(ordered);
   expect(selectWeddingTemplate(starterDraft("Wedding"), "the-wedding-weekend").itinerary).toHaveLength(4);
 });
 it("keeps Preview pages noindex",()=>{
   vi.stubEnv("VERCEL_ENV","preview");
   for(const page of WEDDING_PAGES) expect(staticMetadata(page.path).robots).toMatchObject({index:false});
 });
 it("keeps high resolution exports within mobile canvas bounds and states accurate print resolution",() => {
   for(const s of Object.values(PRINT_SIZES)) {
     expect(s.width*s.height).toBeLessThan(12_000_000);
     expect(Math.max(s.width,s.height)).toBeLessThan(4096);
     expect(s.width/(s.mm[0]/25.4)).toBeCloseTo(s.ppi,0);
     expect(s.height/(s.mm[1]/25.4)).toBeCloseTo(s.ppi,0);
   }
 });
});

