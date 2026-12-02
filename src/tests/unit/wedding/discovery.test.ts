import {describe,it,expect} from "vitest";
import {readFileSync} from "node:fs";
import {WEDDING_TEMPLATES,OCCASIONS} from "@/core/wedding/catalog";
import {orderWeddingTemplates,featuredWeddingTemplate,weddingPreviewPath} from "@/core/wedding/discovery";
import {WEDDING_PAGES} from "@/config/wedding";
import {createHash} from "node:crypto";
import assets from "../../../../docs/wedding-studio/ui-review/preview-assets.json";
describe("Wedding Studio discovery",()=>{
 it("leads with the five illustrated designs and retains every template without mutating the catalog",()=>{
  const before=WEDDING_TEMPLATES.map(t=>t.id),ordered=orderWeddingTemplates(WEDDING_TEMPLATES);
  expect(ordered.slice(0,5).map(t=>t.id)).toEqual(["rajwada-courtyard","rangrez","noor-e-sangeet","champagne-elegance","nachde-nights"]);
  expect(ordered).toHaveLength(28);expect(new Set(ordered.map(t=>t.id)).size).toBe(28);expect(WEDDING_TEMPLATES.map(t=>t.id)).toEqual(before);
 });
 it("opens the same strongest design that leads each occasion strip",()=>{
  for(const occasion of OCCASIONS){const first=orderWeddingTemplates(WEDDING_TEMPLATES.filter(t=>t.occasion===occasion))[0];expect(featuredWeddingTemplate(occasion)).toEqual(first);}
  expect(featuredWeddingTemplate("Wedding").id).toBe("rajwada-courtyard");expect(featuredWeddingTemplate("Mehndi").id).toBe("rangrez");expect(featuredWeddingTemplate("Haldi").id).toBe("haldi-party");
 });
 it("ships actual-render previews for all 28 with bounded bytes and verified asset hashes",()=>{
  expect(assets).toHaveLength(28);
  for(const t of WEDDING_TEMPLATES){const entry=assets.find(a=>a.id===t.id)!;expect(entry).toBeDefined();expect([entry.width,entry.height]).toEqual([800,1120]);expect(entry.bytes).toBeLessThan(250_000);expect(createHash("sha256").update(readFileSync("public"+weddingPreviewPath(t.id))).digest("hex")).toBe(entry.sha256);}
  expect(new Set(assets.filter(a=>a.sample!=="No photograph").map(a=>a.sample)).size).toBeGreaterThan(4);
 });
 it("describes current photo layouts accurately while retaining four distinct SEO routes",()=>{
  expect(new Set(WEDDING_PAGES.map(p=>p.title)).size).toBe(4);expect(new Set(WEDDING_PAGES.map(p=>p.description)).size).toBe(4);
  expect(WEDDING_PAGES.find(p=>p.occasion==="Haldi")!.faqs.map(f=>f.a).join(" ")).toContain("Haldi Party");
  expect(WEDDING_PAGES.find(p=>p.occasion==="Mehndi")!.faqs.map(f=>f.a).join(" ")).toContain("rectangular");
 });
});
