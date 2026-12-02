import {describe,it,expect} from "vitest";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {textBaseline} from "@/core/wedding/text";
import {cropGeometry} from "@/core/wedding/photos";
import {MODERN_TEMPLATES,modernLayout,modernBackgroundSvg} from "@/core/wedding/modern";
import {WEDDING_TEMPLATES,starterDraft,selectWeddingTemplate} from "@/core/wedding/catalog";
import {layerValue,resolveWeddingLayers} from "@/core/wedding/layers";
import {premiumLayout,PREMIUM_TEMPLATES} from "@/core/wedding/premium";
const measure=(text:string,size:number)=>Array.from(new Intl.Segmenter("hi",{granularity:"grapheme"}).segment(text)).length*size*.48;
describe("independent photo framing",()=>{
 it("respects a real zero descender so display caps stay inside their line box",()=>{
  expect(textBaseline({actualBoundingBoxAscent:176,actualBoundingBoxDescent:0},205,205)).toBe(190.5);
  expect(textBaseline({},20,30)).toBe(21.5);
 });
 it("covers landscape and portrait frames without gaps or stretching",()=>{
  for(const source of [[240,120],[120,240],[500,500]])for(const t of MODERN_TEMPLATES)for(const slot of modernLayout(t.id).photos)for(const crop of [{zoom:1,x:0,y:0},{zoom:1,x:100,y:100},{zoom:3,x:50,y:50}]){
   const result=cropGeometry(source[0],source[1],slot.width,slot.height,crop);
   expect(result.width/result.height).toBeCloseTo(slot.width/slot.height,8);
   expect(result.x).toBeGreaterThanOrEqual(0);expect(result.y).toBeGreaterThanOrEqual(0);
   expect(result.x+result.width).toBeLessThanOrEqual(source[0]+1e-6);
   expect(result.y+result.height).toBeLessThanOrEqual(source[1]+1e-6);
  }
 });
 it("moves the crop predictably at endpoints and clamps invalid zoom/positions",()=>{
  const left=cropGeometry(300,100,100,100,{zoom:1,x:0,y:50});
  const right=cropGeometry(300,100,100,100,{zoom:1,x:100,y:50});
  expect(left).toEqual({x:0,y:0,width:100,height:100});expect(right.x).toBe(200);
  expect(cropGeometry(300,100,100,100,{zoom:NaN,x:NaN,y:NaN})).toEqual({x:100,y:0,width:100,height:100});
  expect(cropGeometry(300,100,100,100,{zoom:0,x:-40,y:300})).toEqual(left);
 });
 it("declares two independently identified monochrome and Polaroid slots",()=>{
  const bw=modernLayout("bw-editorial-wedding"),polaroid=modernLayout("polaroid-save-the-date");
  expect(bw.photos.map(slot=>slot.id)).toEqual(["primary","detail"]);expect(bw.photos.every(slot=>slot.monochrome&&slot.radius>0)).toBe(true);
  expect(polaroid.photos.map(slot=>slot.angle)).toEqual([-5,9]);expect(polaroid.photos.every(slot=>(slot.bottomFrame??0)>(slot.frame??0))).toBe(true);
  expect(modernLayout("haldi-party").photos).toHaveLength(1);
 });
});
describe("modern collection review scope and safe typography",()=>{
 it("preserves the approved three photo designs while extending the collection",()=>{
  expect(MODERN_TEMPLATES.slice(0,3).map(t=>t.name)).toEqual(["Haldi Party","Black & White Editorial Wedding","Polaroid Save the Date"]);
  expect(WEDDING_TEMPLATES).toHaveLength(28);expect(WEDDING_TEMPLATES.filter(t=>!t.premium)).toHaveLength(14);
  expect(PREMIUM_TEMPLATES).toHaveLength(5);expect(new Set(WEDDING_TEMPLATES.map(t=>t.id)).size).toBe(28);
 });
 it("fits English and Hindi sample wording and reports excessive text",()=>{
  for(const t of MODERN_TEMPLATES)for(const language of ["en","hi"] as const){
   const draft=starterDraft(t.occasion,language,t.id);
   const resolved=resolveWeddingLayers(draft,modernLayout(t.id).layers,measure);
   for(const r of resolved)expect(!r.value||r.plan.fits,t.id+" "+language+" "+r.layer.field).toBe(true);
  }
  const draft={...starterDraft("Save the Date","en","polaroid-save-the-date"),venue:"W".repeat(180)};
  expect(resolveWeddingLayers(draft,modernLayout(draft.templateId).layers,measure).find(r=>r.layer.field==="venue")?.plan.fits).toBe(false);
 });
 it("keeps all text boxes within bounds and disjoint from photo content",()=>{
  for(const t of MODERN_TEMPLATES){
   const layout=modernLayout(t.id);
   for(const a of layout.layers){
    expect(a.x).toBeGreaterThanOrEqual(0);expect(a.y).toBeGreaterThanOrEqual(0);
    expect(a.x+a.width).toBeLessThanOrEqual(1000);expect(a.y+a.height).toBeLessThanOrEqual(1400);
    for(const b of layout.layers.filter(b=>b!==a)){
     expect(a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y,t.id+" text "+a.field+"/"+b.field).toBe(false);
    }
    for(const p of layout.photos)expect(a.x<p.x+p.width&&a.x+a.width>p.x&&a.y<p.y+p.height&&a.y+a.height>p.y,t.id+" photo "+a.field).toBe(false);
   }
  }
 });
 it("derives date panels from the editable date and clears invalid dates",()=>{
  const d=starterDraft("Wedding","en","bw-editorial-wedding");expect(layerValue(d,"day")).toBe("28");expect(layerValue(d,"monthYear")).toBe("FEB 2027");
  expect(layerValue(d,"weekdayTime")).toBe("Sunday · 6 PM");
  expect(layerValue({...d,date:"2027-02-30"},"day")).toBe("");
  expect(layerValue({...d,date:"2027-01-23"},"numericDate")).toBe("23.01.2027");
 });
 it("preserves authored fields while applying ceremony-specific sample defaults",()=>{
  const d={...starterDraft("Wedding"),name1:"श्रद्धा",message:"Custom invitation",venue:"Our home"};
  const switched=selectWeddingTemplate(d,"haldi-party");
  expect(switched.name1).toBe(d.name1);expect(switched.message).toBe(d.message);expect(switched.venue).toBe(d.venue);
  expect(switched.heading).toBe("HALDI");expect(switched.eventSubtitle).toBe("PARTY");expect(switched.time).toBe("10 AM");
  expect(starterDraft("Sangeet","en","noor-e-sangeet").message).toContain("melodies");
 });
 it("increases the title/name hierarchy without altering decorative artwork",()=>{
  for(const t of PREMIUM_TEMPLATES){
   const layers=premiumLayout(t.id,false).layers;
   const names=layers.filter(l=>["name1","name2","couple","name1Join"].includes(l.field));
   expect(names.every(l=>l.max>=70&&l.lineHeight!<1.3)).toBe(true);
   expect(layers.filter(l=>["intro","venue","message"].includes(l.field)).every(l=>l.max>=25)).toBe(true);
  }
 });
 it("uses original code-native backgrounds without baked people or external images",()=>{
  for(const t of MODERN_TEMPLATES){
   const svg=modernBackgroundSvg(t.id,t);expect(svg).not.toMatch(/<image|https?:\/\/(?!www.w3.org)|data:image/);
   expect(t.artwork).toBeUndefined();expect(svg).toContain(t.paper);
   const preview=readFileSync("public/wedding/templates/"+t.id+".svg","utf8");expect(preview).toContain("Aarya");expect(preview).not.toContain("demos/");
  }
  expect(readFileSync("src/assets/fonts/wedding/Anton-OFL.txt","utf8")).toContain("SIL OPEN FONT LICENSE");
 });
 it("preserves every previous illustration asset hash",()=>{
  const manifest=JSON.parse(readFileSync("src/tests/fixtures/wedding/premium-artwork-hashes.json","utf8")) as {path:string;sha256:string}[];
  for(const entry of manifest)expect(createHash("sha256").update(readFileSync(entry.path)).digest("hex")).toBe(entry.sha256);
 });
});

