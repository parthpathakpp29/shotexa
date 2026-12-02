import { describe,it,expect } from "vitest";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { PREMIUM_TEMPLATES,premiumLayout } from "@/core/wedding/premium";
import { WEDDING_TEMPLATES,starterDraft,selectWeddingTemplate } from "@/core/wedding/catalog";
import { resolveWeddingLayers,layerValue,layerTypeface } from "@/core/wedding/layers";
describe("premium invitation layouts",()=>{
 it("adds exactly the first five approved designs and preserves the fourteen original IDs",()=>{
  expect(PREMIUM_TEMPLATES.map(t=>t.name)).toEqual(["Rajwada Courtyard","Rangrez","Noor-e-Sangeet","Champagne Elegance","Nachde Nights"]);
  expect(WEDDING_TEMPLATES.filter(t=>!t.premium)).toHaveLength(14);
  expect(WEDDING_TEMPLATES).toHaveLength(28);
 });
 it("keeps every text box inside the page and separate from other text and optional photos",()=>{
  for(const template of PREMIUM_TEMPLATES)for(const photo of [false,true]){
   const layout=premiumLayout(template.id,photo);
   for(const box of layout.layers){
    expect(box.x).toBeGreaterThanOrEqual(0);expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.x+box.width).toBeLessThanOrEqual(1000);expect(box.y+box.height).toBeLessThanOrEqual(1400);
    expect(box.min).toBeGreaterThanOrEqual(18);
    for(const other of layout.layers.filter(other=>other!==box)){
     const intersects=box.x<other.x+other.width&&box.x+box.width>other.x&&box.y<other.y+other.height&&box.y+box.height>other.y;
     expect(intersects,template.id+" overlapping "+box.field+" / "+other.field).toBe(false);
    }
    if(layout.photo){
     const p=layout.photo,r=p.radius+4;
     const overlaps=box.x<p.x+r&&box.x+box.width>p.x-r&&box.y<p.y+r&&box.y+box.height>p.y-r;
     expect(overlaps,template.id+" photo overlapping "+box.field).toBe(false);
    }
   }
  }
 });
 it("keeps authored wording across design changes and updates untouched sample wording",()=>{
  const original=starterDraft("Wedding");
  const premium=selectWeddingTemplate(original,"nachde-nights");
  expect(premium.heading).toBe("SANGEET");expect(premium.eventSubtitle).toBe("NIGHT");
  const custom={...premium,name1:"श्रद्धा",intro:"Our own welcome",heading:"An evening together",eventSubtitle:"",tagline:"Custom note",venue:"Home",message:"Please join us"};
  const switched=selectWeddingTemplate(custom,"champagne-elegance");
  for(const key of ["intro","heading","tagline","name1","venue","message"] as const)expect(switched[key]).toBe(custom[key]);
 });
 it("resolves real editable bilingual fields instead of using sample text from artwork",()=>{
  for(const template of PREMIUM_TEMPLATES){
   const draft={...starterDraft(template.occasion,"hi",template.id),name1:"प्रज्ञा",name2:"क्षितिज",intro:"स्नेहपूर्ण आमंत्रण",tagline:"सपरिवार पधारें"};
   const resolved=resolveWeddingLayers(draft,premiumLayout(template.id,false).layers,(text,size)=>Array.from(new Intl.Segmenter("hi",{granularity:"grapheme"}).segment(text)).length*size*.5);
   expect(resolved.filter(r=>r.value.trim()).every(r=>r.plan.fits)).toBe(true);
   expect(resolved.some(r=>r.value.includes("प्रज्ञा"))).toBe(true);
   expect(resolved.some(r=>r.value.includes("क्षितिज"))).toBe(true);
   expect(layerValue(draft,"intro")).toBe("स्नेहपूर्ण आमंत्रण");
   expect(layerValue({...draft,name1:""},"name1Join")).toBe("");
   expect(layerValue({...draft,name2:""},"separator")).toBe("");
   expect(layerTypeface(draft,"क्षितिज","italic")).toBe("hindi");
  }
 });
 it("reports overflow instead of truncating an extra note or escaping the safe box",()=>{
  const draft={...starterDraft("Reception","en","champagne-elegance"),tagline:"W".repeat(120)};
  const resolved=resolveWeddingLayers(draft,premiumLayout(draft.templateId,false).layers,(text,size)=>text.length*size*.8);
  expect(resolved.find(r=>r.layer.field==="tagline")?.plan.fits).toBe(false);
 });
 it("uses only local artwork assets and retains source resolution without pretending to upscale detail",()=>{
  for(const template of PREMIUM_TEMPLATES){
   expect(template.artwork?.src).toMatch(/^\/wedding\/premium\/[a-z-]+\.webp$/);
   expect(template.artwork?.width).toBe(1060);expect(template.artwork?.height).toBe(1484);
   expect(readFileSync("public"+template.artwork!.src).subarray(0,4).toString()).toBe("RIFF");
  }
 });
 it("does not change any original public template artwork bytes",()=>{
  const manifest=JSON.parse(readFileSync("src/tests/fixtures/wedding/v1-template-hashes.json","utf8")) as {path:string;sha256:string}[];
  for(const template of WEDDING_TEMPLATES.filter(t=>!t.premium)){
   const path="public/wedding/templates/"+template.id+".svg";
   const before=manifest.find(entry=>entry.path.replaceAll("\\","/")===path);
   expect(before).toBeDefined();
   expect(createHash("sha256").update(readFileSync(path)).digest("hex")).toBe(before!.sha256);
  }
 });
});

