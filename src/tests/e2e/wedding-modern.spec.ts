import {waitForWeddingPreview} from "../helpers/wedding-preview";
import {test,expect,type Page, isPreviewReviewBootstrap} from "../helpers/preview-test";
import {readFileSync,mkdirSync,writeFileSync} from "node:fs";
import {PNG} from "pngjs";
import {PDFDocument,PDFName,PDFRawStream,PDFDict,decodePDFRawStream} from "pdf-lib";
import {MODERN_TEMPLATES,modernLayout} from "../../core/wedding/modern";
const root="docs/wedding-studio/photo-refinement/evidence";
const capture=process.env.CAPTURE_PHOTO_REFINEMENT==="1";
function save(name:string,bytes:Buffer){if(capture){mkdirSync(root,{recursive:true});writeFileSync(root+"/"+name,bytes);}}
async function ready(page:Page){await expect(page.getByRole("button",{name:/^Download (PNG|JPG|PDF)$/})).toBeEnabled({timeout:30000});}
async function choose(page:Page,id:string){
 const t=MODERN_TEMPLATES.find(t=>t.id===id)!;
 await ready(page); // An occasion chosen before hydration is reset.
 await page.getByLabel("Occasion",{exact:true}).selectOption(t.occasion);
 await page.locator("#wedding-editor").getByRole("button",{name:new RegExp(t.name)}).click();await ready(page);
 await expect(page.getByTestId("wedding-preview")).toHaveAttribute("data-template-id",id);
}
async function download(page:Page,format:"png"|"jpg"|"pdf"){
 await page.getByRole("combobox",{name:"File format",exact:true}).selectOption(format);await ready(page);
 const [file]=await Promise.all([page.waitForEvent("download"),page.getByRole("button",{name:"Download "+format.toUpperCase(),exact:true}).click()]);
 return readFileSync((await file.path())!);
}
function image(name:string,width:number,height:number,color:(x:number,y:number)=>number[]){
 const png=new PNG({width,height});for(let y=0;y<height;y++)for(let x=0;x<width;x++)png.data.set([...color(x,y),255],(y*width+x)*4);
 return {name,mimeType:"image/png",buffer:PNG.sync.write(png)};
}
function pixel(png:PNG,x:number,y:number){const i=(Math.round(y*png.height/1400)*png.width+Math.round(x*png.width/1000))*4;return [...png.data.subarray(i,i+3)];}
test.beforeEach(async({page})=>{await page.addInitScript(()=>localStorage.setItem("shotexa.analytics-consent.v1","rejected"));});
test("three modern layouts start empty, load removable demo slots, and export individual previews",async({page,browserName})=>{
 const requested:string[]=[];page.on("request",request=>{if(request.url().includes("/demos/"))requested.push(request.url());});
 await page.goto("/wedding-invitation-maker");await ready(page);
 expect(requested).toEqual([]);
 for(const t of MODERN_TEMPLATES.slice(0,3)){
  await choose(page,t.id);await page.getByRole("button",{name:"Use English sample wording",exact:true}).click();await ready(page);
  await page.getByRole("button",{name:"Use optional demo photos",exact:true}).click();await ready(page);
  const bytes=await download(page,"png"),png=PNG.sync.read(bytes);expect([png.width,png.height]).toEqual([1500,2100]);
  if(t.id==="haldi-party")expect(pixel(png,500,3)).toEqual([255,240,195]);
  if(browserName==="chromium")save(t.id+"-english.png",bytes);
  for(const slot of modernLayout(t.id).photos)await expect(page.getByRole("button",{name:"Remove "+slot.label.toLowerCase(),exact:true})).toBeVisible();
 }
});
test("monochrome slots replace and crop independently with rounded-frame pixels intact",async({page})=>{
 await page.goto("/wedding-invitation-maker");await choose(page,"bw-editorial-wedding");
 const stripes=image("stripes.png",240,120,x=>x<80?[240,10,10]:x<160?[10,200,10]:[10,10,240]);
 const detail=image("detail.png",80,80,()=>[40,180,80]);
 await page.getByLabel("Portrait photo",{exact:true}).setInputFiles(stripes);await ready(page);
 await page.getByLabel("Detail photo",{exact:true}).setInputFiles(detail);await ready(page);
 await page.getByRole("slider",{name:"Portrait photo zoom",exact:true}).fill("2");
 await page.getByRole("slider",{name:"Portrait photo horizontal position",exact:true}).fill("0");await ready(page);
 const left=PNG.sync.read(await download(page,"png"));expect(pixel(left,292,685)).toEqual([59,59,59]);expect(pixel(left,786,490)).toEqual([143,143,143]);
 await page.getByRole("slider",{name:"Portrait photo horizontal position",exact:true}).fill("100");await ready(page);
 const right=PNG.sync.read(await download(page,"png"));expect(pixel(right,292,685)).toEqual([27,27,27]);expect(pixel(right,786,490)).toEqual([143,143,143]);
 // The rounded corner reveals page paper rather than the photo.
 expect(pixel(right,13,281)).not.toEqual([27,27,27]);
 await page.getByLabel("Portrait photo",{exact:true}).setInputFiles(image("replacement.png",80,80,()=>[255,255,255]));await ready(page);
 const replaced=PNG.sync.read(await download(page,"png"));expect(pixel(replaced,292,685)).toEqual([255,255,255]);expect(pixel(replaced,786,490)).toEqual([143,143,143]);
 await page.getByRole("button",{name:"Remove portrait photo",exact:true}).click();await ready(page);
 const removed=PNG.sync.read(await download(page,"png"));expect(pixel(removed,292,685)).not.toEqual([255,255,255]);expect(pixel(removed,786,490)).toEqual([143,143,143]);
});
test("angled Polaroid frames retain independent vertical crop and removability",async({page,browserName})=>{
 await page.goto("/wedding-invitation-maker");await choose(page,"polaroid-save-the-date");
 await page.getByLabel("Couple photo",{exact:true}).setInputFiles(image("vertical.png",100,240,(_x,y)=>y<80?[210,30,50]:y<160?[30,180,60]:[30,60,210]));await ready(page);
 await page.getByLabel("Memory photo",{exact:true}).setInputFiles(image("memory.png",100,100,()=>[40,180,80]));await ready(page);
 await page.getByRole("slider",{name:"Couple photo zoom",exact:true}).fill("2");
 await page.getByRole("slider",{name:"Couple photo vertical position",exact:true}).fill("0");await ready(page);
 const top=PNG.sync.read(await download(page,"png"));expect(pixel(top,362.5,562.5)).toEqual([210,30,50]);expect(pixel(top,757.5,657.5)).toEqual([40,180,80]);
 await page.getByRole("slider",{name:"Couple photo vertical position",exact:true}).fill("100");await ready(page);
 const bottom=PNG.sync.read(await download(page,"png"));expect(pixel(bottom,362.5,562.5)).toEqual([30,60,210]);expect(pixel(bottom,757.5,657.5)).toEqual([40,180,80]);
 await page.getByRole("button",{name:"Remove memory photo",exact:true}).click();await ready(page);
 const removed=PNG.sync.read(await download(page,"png"));expect(pixel(removed,757.5,657.5)).not.toEqual([40,180,80]);expect(pixel(removed,362.5,562.5)).toEqual([30,60,210]);
 if(browserName==="chromium")save("polaroid-crop-proof.png",PNG.sync.write(bottom));
});
test("Hindi photo designs export matching PNG/JPG/PDF locally and remain usable at phone widths",async({page,browserName})=>{
 const external:string[]=[],uploads:string[]=[],errors:string[]=[];
 const origin=new URL(process.env.E2E_BASE_URL??"http://localhost:3100").origin;
 page.on("request",request=>{const url=new URL(request.url());if(url.origin!==origin&&url.protocol!=="data:"&&!isPreviewReviewBootstrap(request))external.push(request.url());if(!["GET","HEAD"].includes(request.method()))uploads.push(request.url());});
 page.on("pageerror",e=>errors.push(e.message));
 await page.setViewportSize({width:390,height:844});await page.goto("/haldi-invitation-maker");await choose(page,"haldi-party");
 await page.getByRole("combobox",{name:"Date language",exact:true}).selectOption("hi");
 await page.getByRole("button",{name:"Use Hindi sample wording",exact:true}).click();
 await page.getByRole("textbox",{name:"First name",exact:true}).fill("श्रद्धा");await page.getByRole("textbox",{name:"Second name",exact:true}).fill("क्षितिज");
 await page.getByLabel("Main photo",{exact:true}).setInputFiles(image("local.png",150,100,()=>[185,80,98]));await ready(page);
 const bytes=await download(page,"png"),png=PNG.sync.read(bytes);save("haldi-hindi-"+browserName+".png",bytes);
 expect(pixel(png,500,783)).toEqual([185,80,98]);
 const jpg=await download(page,"jpg");expect(jpg.subarray(0,3)).toEqual(Buffer.from([255,216,255]));
 const pdfBytes=await download(page,"pdf"),pdf=await PDFDocument.load(pdfBytes);
 expect(pdf.getPage(0).getWidth()).toBeCloseTo(360,3);expect(pdf.getPage(0).getHeight()).toBeCloseTo(504,3);
 const resources=pdf.getPage(0).node.Resources()!.lookup(PDFName.of("XObject")) as PDFDict;let verified=false;
 for(const [,ref] of resources.entries()){
  const stream=pdf.context.lookup(ref);if(stream instanceof PDFRawStream&&stream.dict.get(PDFName.of("Subtype"))===PDFName.of("Image")){
   const data=decodePDFRawStream(stream).decode();expect(data.length).toBe(1500*2100*3);let mismatch=0;
   for(let i=0;i<1500*2100;i++)for(let c=0;c<3;c++)if(data[i*3+c]!==png.data[i*4+c])mismatch++;
   expect(mismatch).toBe(0);verified=true;
  }
 }expect(verified).toBe(true);
 if(browserName==="chromium"){save("haldi-hindi.pdf",pdfBytes);save("haldi-hindi.jpg",jpg);}
 await page.getByRole("textbox",{name:"Venue",exact:true}).fill("W".repeat(180));
 await waitForWeddingPreview(page);await expect(page.locator("#wedding-editor").getByRole("alert")).toContainText("Venue");
 await expect(page.getByRole("button",{name:"Download PDF",exact:true})).toBeDisabled();
 await page.getByRole("textbox",{name:"Venue",exact:true}).fill("जयपुर");await ready(page);
 await page.getByLabel("Main photo",{exact:true}).setInputFiles({name:"invalid.svg",mimeType:"image/svg+xml",buffer:Buffer.from("<svg/>")});
 await expect(page.getByRole("status").filter({hasText:"Choose a PNG, JPG or WebP photo."})).toBeVisible();
 await page.setViewportSize({width:360,height:800});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 expect(external).toEqual([]);expect(uploads).toEqual([]);expect(errors).toEqual([]);
 expect(await page.evaluate(()=>JSON.stringify(localStorage))).not.toContain("श्रद्धा");
 if(capture){mkdirSync(root,{recursive:true});await page.locator("#wedding-preview").evaluate(el=>scrollTo(0,el.getBoundingClientRect().top+scrollY-80));await page.screenshot({path:root+"/phone-"+browserName+".png"});}
});

