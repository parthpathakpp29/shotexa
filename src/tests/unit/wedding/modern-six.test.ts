import {describe,it,expect} from "vitest";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {MORE_MODERN_TEMPLATES} from "@/core/wedding/modern-additions";
import {modernLayout,modernBackgroundSvg} from "@/core/wedding/modern";
import {WEDDING_TEMPLATES,starterDraft,selectWeddingTemplate,templateById} from "@/core/wedding/catalog";
import {resolveWeddingLayers} from "@/core/wedding/layers";
import {premiumLayout} from "@/core/wedding/premium";
import {cropGeometry} from "@/core/wedding/photos";
import approved from "../../fixtures/wedding/approved-22.json";
const measure=(value:string,size:number)=>Array.from(new Intl.Segmenter("hi",{granularity:"grapheme"}).segment(value)).length*size*.48;
describe("six modern additions and approved collection preservation",()=>{
 it("preserves all approved metadata, wording, layout definitions and crawlable preview bytes",()=>{
  expect(approved).toHaveLength(22);
  for(const baseline of approved){
   const t=templateById(baseline.template.id);expect(t).toEqual(baseline.template);
   expect(starterDraft(t.occasion,"en",t.id)).toEqual(baseline.english);expect(starterDraft(t.occasion,"hi",t.id)).toEqual(baseline.hindi);
   if(baseline.layout)expect(t.modern?modernLayout(t.id):premiumLayout(t.id,false)).toEqual(baseline.layout);
   expect(createHash("sha256").update(readFileSync("public/wedding/templates/"+t.id+".svg")).digest("hex")).toBe(baseline.preview);
  }
  expect(WEDDING_TEMPLATES).toHaveLength(28);
 });
 it("provides six distinct compositions with the required independent frame counts",()=>{
  expect(MORE_MODERN_TEMPLATES.map(t=>modernLayout(t.id).photos.length)).toEqual([1,1,1,1,3,2]);
  const signatures=MORE_MODERN_TEMPLATES.map(t=>{
   const layout=modernLayout(t.id);expect(new Set(layout.photos.map(p=>p.id)).size).toBe(layout.photos.length);
   expect(layout.layers.some(l=>l.field==="venue")).toBe(true);expect(layout.layers.some(l=>l.field==="message")).toBe(true);
   expect(modernBackgroundSvg(t.id,t)).not.toMatch(/<image|<text|data:image/);
   return JSON.stringify(layout.photos.map(p=>[p.x,p.y,p.width,p.height,p.radius]));
  });expect(new Set(signatures).size).toBe(6);
 });
 it("fits long English and Hindi names inside each design's original safe boxes",()=>{
  for(const t of MORE_MODERN_TEMPLATES)for(const language of ["en","hi"] as const){
   const d={...starterDraft(t.occasion,language,t.id),name1:language==="en"?"Chandrashekhar Sharma":"चन्द्रशेखर शर्मा",name2:language==="en"?"Mrinalini Vishwanathan":"मृणालिनी विश्वनाथन"};
   for(const r of resolveWeddingLayers(d,modernLayout(t.id).layers,measure))expect(!r.value||r.plan.fits,t.id+" "+language+" "+r.layer.field).toBe(true);
  }
 });
 it("fits short Hindi intro, invitation and tagline in every new template",()=>{
  for(const t of MORE_MODERN_TEMPLATES){
   const draft={...starterDraft(t.occasion,"hi",t.id),intro:"सप्रेम आमंत्रण",message:"सपरिवार पधारें",tagline:"सप्रेम आमंत्रण"};
   for(const r of resolveWeddingLayers(draft,modernLayout(t.id).layers,measure))expect(!r.value||r.plan.fits,t.id+" "+r.layer.field).toBe(true);
  }
 });
 it("keeps authored wording when moving between all six designs",()=>{
  let draft={...starterDraft("Wedding"),name1:"श्रद्धा",name2:"क्षितिज",intro:"Our families",heading:"Our celebration",venue:"Our home",message:"Please join us",tagline:"With love",time:"Dusk",date:"2028-03-12"};
  for(const t of MORE_MODERN_TEMPLATES){draft=selectWeddingTemplate(draft,t.id);expect([draft.name1,draft.name2,draft.intro,draft.heading,draft.venue,draft.message,draft.tagline,draft.time,draft.date]).toEqual(["श्रद्धा","क्षितिज","Our families","Our celebration","Our home","Please join us","With love","Dusk","2028-03-12"]);}
 });
 it("keeps fractional crop translations nonnegative for narrow portrait frames",()=>{
  const p=modernLayout("warm-mosaic").photos[0],crop=cropGeometry(500,500,p.width,p.height,{zoom:1,x:100,y:100});
  expect(crop.x).toBeGreaterThanOrEqual(0);expect(crop.y).toBeGreaterThanOrEqual(0);expect(crop.height).toBeCloseTo(500,8);
 });
});
