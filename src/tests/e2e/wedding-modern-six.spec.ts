import {waitForWeddingPreview} from "../helpers/wedding-preview";
import {test,expect,type Page, isPreviewReviewBootstrap} from "../helpers/preview-test";
import {readFileSync,mkdirSync,writeFileSync} from "node:fs";
import {PNG} from "pngjs";
import {PDFDocument,PDFName,PDFRawStream,PDFDict,decodePDFRawStream} from "pdf-lib";
import {MORE_MODERN_TEMPLATES} from "../../core/wedding/modern-additions";
import {modernLayout} from "../../core/wedding/modern";
const root="docs/wedding-studio/modern-six/evidence";
const capture=process.env.CAPTURE_MODERN_SIX==="1";
function save(name:string,bytes:Buffer){if(capture){mkdirSync(root,{recursive:true});writeFileSync(root+"/"+name,bytes);}}
async function ready(page:Page){await expect(page.getByRole("button",{name:/^Download (PNG|JPG|PDF)$/})).toBeEnabled({timeout:30000});}
async function download(page:Page,format:"png"|"jpg"|"pdf"){
 await page.getByRole("combobox",{name:"File format",exact:true}).selectOption(format);await ready(page);
 const [file]=await Promise.all([page.waitForEvent("download"),page.getByRole("button",{name:"Download "+format.toUpperCase(),exact:true}).click()]);
 return readFileSync((await file.path())!);
}
function source(index:number){const png=new PNG({width:300,height:100});for(let y=0;y<100;y++)for(let x=0;x<300;x++)png.data.set(index===0?(x<150?[210,35,55,255]:[35,70,210,255]):index===1?[40,170,90,255]:[205,140,35,255],(y*300+x)*4);return {name:"local-"+index+".png",mimeType:"image/png",buffer:PNG.sync.write(png)};}
function center(png:PNG,p:{x:number;y:number;width:number;height:number}){const index=(Math.round((p.y+p.height/2)*png.height/1400)*png.width+Math.round((p.x+p.width/2)*png.width/1000))*4;return [...png.data.subarray(index,index+3)];}
function samePdfPixels(bytes:Buffer,png:PNG,pdf:PDFDocument){
 const dict=pdf.getPage(0).node.Resources()!.lookup(PDFName.of("XObject")) as PDFDict;let found=false;
 for(const [,ref] of dict.entries()){
  const stream=pdf.context.lookup(ref);if(stream instanceof PDFRawStream&&stream.dict.get(PDFName.of("Subtype"))===PDFName.of("Image")){
   const data=decodePDFRawStream(stream).decode();expect(data.length).toBe(png.width*png.height*3);let differences=0;
   for(let i=0;i<png.width*png.height;i++)for(let c=0;c<3;c++)if(data[i*3+c]!==png.data[i*4+c])differences++;
   expect(differences).toBe(0);found=true;
  }
 }expect(found).toBe(true);expect(bytes.subarray(0,4).toString()).toBe("%PDF");
}
test.beforeEach(async({page})=>{await page.addInitScript(()=>localStorage.setItem("shotexa.analytics-consent.v1","rejected"));});
for(const template of MORE_MODERN_TEMPLATES)test(template.name+" edits bilingual long names, independent crops and real local print exports",async({page,browserName})=>{
 const external:string[]=[],uploads:string[]=[],errors:string[]=[];
 const origin=new URL(process.env.E2E_BASE_URL??"http://localhost:3100").origin;
 page.on("request",r=>{const u=new URL(r.url());if(u.origin!==origin&&u.protocol!=="data:"&&!isPreviewReviewBootstrap(r))external.push(r.url());if(!["GET","HEAD"].includes(r.method()))uploads.push(r.url());});page.on("pageerror",e=>errors.push(e.message));
 await page.setViewportSize({width:390,height:844});await page.goto("/wedding-invitation-maker");await ready(page);
 await page.getByLabel("Occasion",{exact:true}).selectOption(template.occasion);
 await page.locator("#wedding-editor").getByRole("button",{name:new RegExp(template.name.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"))}).click();await ready(page);
 await page.getByRole("button",{name:"Use English sample wording",exact:true}).click();await ready(page);
 const slots=modernLayout(template.id).photos;
 await expect(page.getByRole("button",{name:/^Remove /})).toHaveCount(0);
 await page.getByRole("button",{name:"Use optional demo photos",exact:true}).click();await ready(page);
 for(const slot of slots){const crop=slot.demoCrop??{zoom:1,x:50,y:50};for(const [key,label] of [["zoom","zoom"],["x","horizontal position"],["y","vertical position"]] as const)await expect(page.getByRole("slider",{name:slot.label+" "+label,exact:true})).toHaveValue(String(crop[key]));}
 for(const [index,slot] of slots.entries()){await page.getByLabel(slot.label,{exact:true}).setInputFiles(source(index));await ready(page);}
 await page.getByRole("textbox",{name:"First name",exact:true}).fill("Chandrashekhar Sharma");await page.getByRole("textbox",{name:"Second name",exact:true}).fill("Mrinalini Vishwanathan");await ready(page);
 const primary=slots[0];await page.getByRole("slider",{name:primary.label+" zoom",exact:true}).fill("1.5");await page.getByRole("slider",{name:primary.label+" horizontal position",exact:true}).fill("0");await ready(page);
 const left=PNG.sync.read(await download(page,"png"));expect([left.width,left.height]).toEqual([1500,2100]);expect(center(left,primary)).toEqual([210,35,55]);
 await page.getByRole("slider",{name:primary.label+" horizontal position",exact:true}).fill("100");await ready(page);
 const right=PNG.sync.read(await download(page,"png"));expect(center(right,primary)).toEqual([35,70,210]);
 for(const [index,slot] of slots.entries())if(index>0)expect(center(right,slot)).toEqual(index===1?[40,170,90]:[205,140,35]);
 const jpg=await download(page,"jpg");expect(jpg.subarray(0,3)).toEqual(Buffer.from([255,216,255]));
 await page.getByRole("combobox",{name:"Date language",exact:true}).selectOption("hi");await page.getByRole("button",{name:"Use Hindi sample wording",exact:true}).click();
 await page.getByRole("textbox",{name:"First name",exact:true}).fill("चन्द्रशेखर शर्मा");await page.getByRole("textbox",{name:"Second name",exact:true}).fill("मृणालिनी विश्वनाथन");
 await page.getByRole("textbox",{name:"Intro line",exact:true}).fill("सप्रेम आमंत्रण");await page.getByRole("textbox",{name:"Invitation message",exact:true}).fill("सपरिवार पधारें");await page.getByRole("textbox",{name:"Extra note / tagline",exact:true}).fill("सप्रेम आमंत्रण");await ready(page);
 const hindi=await download(page,"png"),png=PNG.sync.read(hindi),pdfBytes=await download(page,"pdf"),pdf=await PDFDocument.load(pdfBytes);
 expect(pdf.getPage(0).getWidth()).toBeCloseTo(360,3);expect(pdf.getPage(0).getHeight()).toBeCloseTo(504,3);samePdfPixels(pdfBytes,png,pdf);
 if(browserName==="chromium"){save(template.id+"-long-hindi.png",hindi);save(template.id+"-hindi.pdf",pdfBytes);}
 if(slots.length>1){const slot=slots.at(-1)!;await page.getByRole("button",{name:"Remove "+slot.label.toLowerCase(),exact:true}).click();await ready(page);const removed=PNG.sync.read(await download(page,"png"));expect(center(removed,primary)).toEqual([35,70,210]);expect(center(removed,slot)).not.toEqual(slots.length===2?[40,170,90]:[205,140,35]);}
 await page.getByRole("combobox",{name:"File format",exact:true}).selectOption("pdf");await ready(page);
 await page.getByRole("textbox",{name:"Venue",exact:true}).fill("W".repeat(180));await waitForWeddingPreview(page);await expect(page.locator("#wedding-editor").getByRole("alert")).toContainText("Venue");await expect(page.getByRole("button",{name:"Download PDF",exact:true})).toBeDisabled();
 await page.getByRole("textbox",{name:"Venue",exact:true}).fill("जयपुर");await ready(page);
 for(const width of [360,390,1440]){await page.setViewportSize({width,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);}
 expect(external).toEqual([]);expect(uploads).toEqual([]);expect(errors).toEqual([]);expect(await page.evaluate(()=>JSON.stringify(localStorage))).not.toContain("चन्द्रशेखर");
});
